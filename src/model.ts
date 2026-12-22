import { env, pipeline } from '@huggingface/transformers';
import { eligibleWording, fallbackWording, wordingPrompt } from './questionWording.ts';
import { modelLoader, prepareModels } from './modelSession.ts';
import { analyseWritten } from './writtenEvidence.ts';
import type { Question } from './questions.ts';
import { interpretEvidence, type AnswerSource, type AnswerEvidence } from './evidence.ts';

export type { AnswerSource, HypothesisEvidence, AnswerEvidence } from './evidence.ts';

env.allowLocalModels = false;
env.useBrowserCache = true;
const wasm = env.backends.onnx.wasm ?? null;
if (wasm !== null) {
    wasm.wasmPaths = new URL('../onnx/', import.meta.url).href;
    wasm.numThreads = 1;
}

type Status = { type: 'progress'; label: string; percent: number | null; hypothesesReady: boolean };
type Result = { type: 'ready'; generatorReady: boolean } | { type: 'question'; prompt: string; generated: boolean } | { type: 'result'; evidence: AnswerEvidence } | { type: 'error'; message: string };
export type ModelEvent = { requestId: number; event: Status | Result };
export type ModelRequest = { requestId: number } & ({ kind: 'prepare' } | { kind: 'answer'; question: Question; answer: string; source: AnswerSource; candidates: readonly Question[] } | { kind: 'question'; question: Question; forbidden: readonly string[] });
type AnswerRequest = Extract<ModelRequest, { kind: 'answer' }>;
type QuestionRequest = Extract<ModelRequest, { kind: 'question' }>;

let activeRequestId = 0;
let generatorAvailable = true;
const send = (event: Status | Result): void => self.postMessage({ requestId: activeRequestId, event });
const prepare = () => pipeline('zero-shot-classification', 'Xenova/mobilebert-uncased-mnli', {
    dtype: 'q8',
    revision: '8b0ea66ab7b190bba77418ba03b67d69cfc9a1ee',
    device: 'wasm',
    progress_callback: entry => {
        if (entry.status !== 'progress') return;
        send({ type: 'progress', label: 'Loading the neural answer model (1 of 2). The first download may take a while.', percent: entry.progress, hypothesesReady: false });
    }
});
const getClassifier = modelLoader(async () => {
    send({ type: 'progress', label: 'Loading the neural answer model (1 of 2). The first download may take a while.', percent: null, hypothesesReady: false });
    const classify = await prepare();
    send({ type: 'progress', label: 'Preparing the neural answer model', percent: null, hypothesesReady: false });
    await classify('This is a test.', ['This is a test.'], { hypothesis_template: '{}', multi_label: true });
    return classify;
}, true);

function premise(request: AnswerRequest): string {
    const { question, answer } = request;
    const direct = answer.trim().toLowerCase().replace(/[.!?]+$/, '');
    const response = direct === 'yes' ? question.yes : direct === 'no' ? question.no : answer;
    return response;
}

async function analyse(request: AnswerRequest): Promise<void> {
    const classify = await getClassifier();
    send({ type: 'progress', label: 'Testing both hypotheses', percent: null, hypothesesReady: true });
    if (request.source === 'written') {
        const evidence = await analyseWritten(classify, request.question, request.answer, request.candidates, percent => send({ type: 'progress', label: 'Checking further clues', percent, hypothesesReady: false }));
        send({ type: 'result', evidence });
        return;
    }
    const labels = [request.question.yes, request.question.no];
    const result = await classify(premise(request), labels, { hypothesis_template: '{}.', multi_label: true });
    const first = Array.isArray(result) ? (result[0] ?? null) : result;
    if (first === null) throw new Error('The model returned no hypothesis scores.');
    const yes = first.scores[first.labels.indexOf(request.question.yes)] ?? 0;
    const no = first.scores[first.labels.indexOf(request.question.no)] ?? 0;
    send({ type: 'result', evidence: { ...interpretEvidence(yes, no, request.source), related: [] } });
}

const prepareGenerator = () => pipeline('text2text-generation', 'Xenova/flan-t5-small', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: entry => {
        if (entry.status === 'progress') send({ type: 'progress', label: 'Loading the neural question model (2 of 2). The first download may take a while.', percent: entry.progress, hypothesesReady: false });
    }
});
const getGenerator = modelLoader(async () => {
    send({ type: 'progress', label: 'Loading the neural question model (2 of 2). The first download may take a while.', percent: null, hypothesesReady: false });
    const generate = await prepareGenerator();
    send({ type: 'progress', label: 'Preparing the neural question model', percent: null, hypothesesReady: false });
    await generate('Rewrite: Is this a test?', { do_sample: false, max_new_tokens: 1 });
    return generate;
});

async function entails(premiseText: string, hypothesisText: string): Promise<boolean> {
    const classify = await getClassifier();
    const output = await classify(premiseText, [hypothesisText], { hypothesis_template: '{}', multi_label: true });
    const row = Array.isArray(output) ? (output[0] ?? null) : output;
    return row !== null && (row.scores[0] ?? 0) >= .6;
}

async function validQuestion(request: QuestionRequest, candidate: string): Promise<boolean> {
    if (!eligibleWording(candidate, request.forbidden) || candidate === request.question.prompt) return false;
    send({ type: 'progress', label: 'Checking question meaning', percent: null, hypothesesReady: false });
    return await entails(request.question.prompt, candidate) && await entails(candidate, request.question.prompt);
}

async function generateQuestion(request: QuestionRequest): Promise<void> {
    if (!generatorAvailable) {
        send({ type: 'question', prompt: fallbackWording(request.question), generated: false });
        return;
    }
    const generate = await getGenerator();
    send({ type: 'progress', label: 'Writing the next question', percent: null, hypothesesReady: false });
    const output = await generate(wordingPrompt(request.question), { do_sample: true, temperature: .85, top_k: 40, max_new_tokens: 55 });
    const first = output[0] ?? null;
    const row = Array.isArray(first) ? (first[0] ?? null) : first;
    const candidate = row === null ? '' : row.generated_text.trim();
    const generated = await validQuestion(request, candidate);
    send({ type: 'question', prompt: generated ? candidate : fallbackWording(request.question), generated });
}

async function handleRequest(request: ModelRequest): Promise<void> {
    activeRequestId = request.requestId;
    if (request.kind === 'prepare') {
        await prepareModels(getClassifier, getGenerator).then(available => {
            generatorAvailable = available;
            send({ type: 'ready', generatorReady: available });
        }).catch((error: Error) => send({ type: 'error', message: error.message }));
        return;
    }
    if (request.kind === 'question') {
        await generateQuestion(request).catch((error: Error) => {
            console.warn('Question generation failed:', error.message);
            send({ type: 'question', prompt: fallbackWording(request.question), generated: false });
        });
        return;
    }
    await analyse(request).catch((error: Error) => {
        send({ type: 'error', message: error.message });
    });
}

// Cancelled UI requests may finish in the background. Serialise inference so
// they never overlap with the next question or reinitialise the models.
let queued = Promise.resolve();
self.addEventListener('message', (event: MessageEvent<ModelRequest>) => {
    queued = queued.then(() => handleRequest(event.data));
});
