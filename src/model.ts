import { env, pipeline } from '@huggingface/transformers';
import { eligibleWording, fallbackWording, wordingPrompt } from './questionWording.ts';
import type { Question } from './questions.ts';
import { interpretEvidence, type AnswerSource, type HypothesisEvidence } from './evidence.ts';

export type { AnswerSource, HypothesisEvidence } from './evidence.ts';

env.allowLocalModels = false;
env.useBrowserCache = true;
const wasm = env.backends.onnx.wasm ?? null;
if (wasm !== null) {
    wasm.wasmPaths = new URL('../onnx/', import.meta.url).href;
    wasm.numThreads = 1;
}

type Status = { type: 'progress'; label: string; percent: number | null };
type Result = { type: 'question'; prompt: string; generated: boolean } | { type: 'result'; evidence: HypothesisEvidence } | { type: 'error'; message: string };
export type ModelEvent = Status | Result;
export type ModelRequest = { kind: 'answer'; question: Question; answer: string; source: AnswerSource } | { kind: 'question'; question: Question; forbidden: readonly string[] };
type AnswerRequest = Extract<ModelRequest, { kind: 'answer' }>;
type QuestionRequest = Extract<ModelRequest, { kind: 'question' }>;

const send = (event: ModelEvent): void => self.postMessage(event);
const prepare = () => pipeline('zero-shot-classification', 'Xenova/mobilebert-uncased-mnli', {
    dtype: 'q8',
    revision: '8b0ea66ab7b190bba77418ba03b67d69cfc9a1ee',
    device: 'wasm',
    progress_callback: entry => {
        if (entry.status !== 'progress') return;
        send({ type: 'progress', label: 'Downloading ' + entry.file, percent: entry.progress });
    }
});
let classifier: ReturnType<typeof prepare> | null = null;

function premise(request: AnswerRequest): string {
    const { question, answer } = request;
    const direct = answer.trim().toLowerCase().replace(/[.!?]+$/, '');
    const response = direct === 'yes' ? question.yes : direct === 'no' ? question.no : answer;
    return 'Where I grew up: ' + question.prompt + ' My answer: ' + response;
}

async function analyse(request: AnswerRequest): Promise<void> {
    send({ type: 'progress', label: 'Loading MobileBERT', percent: null });
    classifier ??= prepare();
    const classify = await classifier;
    send({ type: 'progress', label: 'Testing both hypotheses', percent: null });
    const labels = [request.question.yes, request.question.no];
    const result = await classify(premise(request), labels, { hypothesis_template: '{}.', multi_label: true });
    const first = Array.isArray(result) ? (result[0] ?? null) : result;
    if (first === null) throw new Error('The model returned no hypothesis scores.');
    const yes = first.scores[first.labels.indexOf(request.question.yes)] ?? 0;
    const no = first.scores[first.labels.indexOf(request.question.no)] ?? 0;
    send({ type: 'result', evidence: interpretEvidence(yes, no, request.source) });
}

const prepareGenerator = () => pipeline('text2text-generation', 'Xenova/flan-t5-small', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: entry => {
        if (entry.status === 'progress') send({ type: 'progress', label: 'Downloading question model: ' + entry.file, percent: entry.progress });
    }
});
let generator: ReturnType<typeof prepareGenerator> | null = null;

async function entails(premiseText: string, hypothesisText: string): Promise<boolean> {
    classifier ??= prepare();
    const classify = await classifier;
    const output = await classify(premiseText, [hypothesisText], { hypothesis_template: '{}', multi_label: true });
    const row = Array.isArray(output) ? (output[0] ?? null) : output;
    return row !== null && (row.scores[0] ?? 0) >= .6;
}

async function validQuestion(request: QuestionRequest, candidate: string): Promise<boolean> {
    if (!eligibleWording(candidate, request.forbidden) || candidate === request.question.prompt) return false;
    send({ type: 'progress', label: 'Checking question meaning', percent: null });
    return await entails(request.question.prompt, candidate) && await entails(candidate, request.question.prompt);
}

async function generateQuestion(request: QuestionRequest): Promise<void> {
    send({ type: 'progress', label: 'Preparing question model', percent: null });
    generator ??= prepareGenerator();
    const generate = await generator;
    send({ type: 'progress', label: 'Writing the next question', percent: null });
    const output = await generate(wordingPrompt(request.question), { do_sample: true, temperature: .85, top_k: 40, max_new_tokens: 55 });
    const first = output[0] ?? null;
    const row = Array.isArray(first) ? (first[0] ?? null) : first;
    const candidate = row === null ? '' : row.generated_text.trim();
    const generated = await validQuestion(request, candidate);
    send({ type: 'question', prompt: generated ? candidate : fallbackWording(request.question), generated });
}

self.addEventListener('message', (event: MessageEvent<ModelRequest>) => {
    const request = event.data;
    if (request.kind === 'question') {
        generateQuestion(request).catch(() => {
            generator = null;
            send({ type: 'question', prompt: fallbackWording(request.question), generated: false });
        });
        return;
    }
    analyse(request).catch((error: Error) => {
        classifier = null;
        send({ type: 'error', message: error.message });
    });
});
