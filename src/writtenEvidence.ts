import { MobileBertForSequenceClassification, type ZeroShotClassificationPipeline } from '@huggingface/transformers';
import { interpretEvidence, type HypothesisEvidence } from './evidence.ts';
import type { Question } from './questions.ts';

interface Inference {
    entailment: number;
    contradiction: number;
}

export function writtenPremise(question: Question, answer: string): string {
    const text = answer.trim().replaceAll('’', "'");
    // Keep complete statements free of the question's competing wording.
    // Only short fragments need the original question for context.
    const fragment = /^(?:yes|no|sometimes|rarely|often|usually|never|not really|only|depends)\b/i.test(text);
    return fragment && text.split(/\s+/).length <= 5 ? 'Question: ' + question.prompt + ' Answer: ' + text : text;
}

export function writtenHypotheses(question: Question): readonly [string, string] {
    // Symmetric, explicit claims distinguish snowfall from snow settling.
    if (question.id === 'snow') return ['Snow regularly settled on the streets where I grew up', 'Snow did not regularly settle on the streets where I grew up'];
    return [question.yes, question.no];
}

// The pinned model orders its logits as entailment, neutral, contradiction.
export function nliProbabilities(logits: Float32Array): Inference {
    if (logits.length !== 3 || !logits.every(Number.isFinite)) throw new Error('Invalid MobileBERT inference');
    const max = Math.max(...logits);
    const weights = Array.from(logits, value => Math.exp(value - max));
    const total = weights.reduce((sum, value) => sum + value, 0);
    return { entailment: (weights[0] ?? 0) / total, contradiction: (weights[2] ?? 0) / total };
}

export function writtenSupport(yes: Inference, no: Inference, complementary: boolean): HypothesisEvidence {
    // For explicitly complementary claims, contradicting one supports the
    // other. Otherwise require positive entailment rather than guessing.
    const forward = complementary ? Math.max(yes.entailment, no.contradiction) : yes.entailment;
    const reverse = complementary ? Math.max(no.entailment, yes.contradiction) : no.entailment;
    return interpretEvidence(forward, reverse, 'written');
}

async function infer(classifier: ZeroShotClassificationPipeline, premise: string, claim: string): Promise<Inference> {
    const model = classifier.model;
    if (!(model instanceof MobileBertForSequenceClassification)) throw new Error('Unexpected answer model');
    const inputs = classifier.tokenizer._call(premise, { text_pair: claim + '.', padding: true, truncation: true });
    const result = await model._call(inputs);
    const logits = result.logits.flatten();
    if (logits.size !== 3) throw new Error('Unexpected answer logits');
    return nliProbabilities(Float32Array.from([0, 1, 2], index => Number(logits._getitem(index).item())));
}

export async function analyseWritten(classifier: ZeroShotClassificationPipeline, question: Question, answer: string): Promise<HypothesisEvidence> {
    const premise = writtenPremise(question, answer);
    const [positive, negative] = writtenHypotheses(question);
    const yes = await infer(classifier, premise, positive);
    const no = await infer(classifier, premise, negative);
    return writtenSupport(yes, no, question.id === 'snow');
}
