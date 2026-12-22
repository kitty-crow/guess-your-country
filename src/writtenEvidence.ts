import { MobileBertForSequenceClassification, type ZeroShotClassificationPipeline } from '@huggingface/transformers';
import { interpretEvidence, type HypothesisEvidence, type AnswerEvidence, type TraitEvidence } from './evidence.ts';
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

async function inferTrait(classifier: ZeroShotClassificationPipeline, premise: string, question: Question): Promise<HypothesisEvidence> {
    const [positive, negative] = writtenHypotheses(question);
    const yes = await infer(classifier, premise, positive);
    const no = await infer(classifier, premise, negative);
    return writtenSupport(yes, no, question.id === 'snow');
}

export async function analyseWritten(classifier: ZeroShotClassificationPipeline, question: Question, answer: string, candidates: readonly Question[], progress: (percent: number) => void): Promise<AnswerEvidence> {
    const premise = writtenPremise(question, answer);
    const evidence = await inferTrait(classifier, premise, question);
    const related: TraitEvidence[] = [];
    if (premise !== answer.trim().replaceAll('’', "'") || answer.trim().split(/\s+/).length < 3) return { ...evidence, related };
    for (const [index, candidate] of candidates.entries()) {
        const support = await inferTrait(classifier, premise, candidate);
        if (Math.max(support.yes, support.no) >= .8 && Math.abs(support.value - .5) >= .225) related.push({ questionId: candidate.id, value: support.value });
        progress((index + 1) / candidates.length * 100);
    }
    return { ...evidence, related: related.sort((a, b) => Math.abs(b.value - .5) - Math.abs(a.value - .5)).slice(0, 4) };
}
