import { env, pipeline } from '@huggingface/transformers';
import type { Question } from './questions.ts';

env.allowLocalModels = false;
env.useBrowserCache = true;

type Status = { type: 'progress'; label: string; percent: number | null };
type Result = { type: 'result'; value: number } | { type: 'error'; message: string };
export type ModelEvent = Status | Result;
export interface ModelRequest { question: Question; answer: string }

const send = (event: ModelEvent): void => self.postMessage(event);
const prepare = () => pipeline('zero-shot-classification', 'Xenova/mobilebert-uncased-mnli', {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: entry => {
        if (entry.status !== 'progress') return;
        send({ type: 'progress', label: 'Downloading ' + entry.file, percent: entry.progress });
    }
});
let classifier: ReturnType<typeof prepare> | null = null;

async function analyse(request: ModelRequest): Promise<void> {
    send({ type: 'progress', label: 'Loading MobileBERT', percent: null });
    classifier ??= prepare();
    const classify = await classifier;
    send({ type: 'progress', label: 'Interpreting answer', percent: null });
    const labels = [request.question.yes, request.question.no, 'The answer is unclear, mixed or unknown'];
    const result = await classify(request.question.prompt + ' Answer: ' + request.answer, labels, { hypothesis_template: '{}' });
    const first = Array.isArray(result) ? (result[0] ?? null) : result;
    if (first === null) {
        send({ type: 'result', value: .5 });
        return;
    }
    const label = first.labels[0] ?? '';
    const confidence = first.scores[0] ?? 0;
    const value = confidence < .55 ? .5 : label === request.question.yes ? 1 : label === request.question.no ? 0 : .5;
    send({ type: 'result', value });
}

self.addEventListener('message', (event: MessageEvent<ModelRequest>) => {
    analyse(event.data).catch((error: Error) => {
        classifier = null;
        send({ type: 'error', message: error.message });
    });
});
