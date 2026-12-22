import { cityPrediction, type EnrichedAnswer, type Rank } from './engine.ts';
import type { AnswerSource, HypothesisEvidence, TraitEvidence } from './evidence.ts';
import type { Question } from './questions.ts';
import { readJson, hasFields } from './json.ts';
import version from '../version.json';

export type ResultOutcome = 'completed' | 'correct' | 'countryOnly' | 'incorrect' | 'countryCorrect';

export interface TrainingAnswer extends EnrichedAnswer {
    source: AnswerSource;
    prompt: string;
    yesHypothesis: string;
    noHypothesis: string;
    yes: number;
    no: number;
    text: string;
    textConsent: boolean;
}

export interface Feedback {
    schema: 1;
    version: string;
    modelRevision: string;
    country: string;
    city: string;
    answers: readonly TrainingAnswer[];
    guesses: readonly { country: string; score: number }[];
    cityGuesses: readonly { city: string; score: number }[];
    predictedCountry: string;
    predictedCity: string;
    consent: true;
    consentVersion: string;
}

export function trainingAnswer(question: Question, evidence: HypothesisEvidence, source: AnswerSource, consentedText: string, related: readonly TraitEvidence[] = []): TrainingAnswer {
    return { questionId: question.id, value: evidence.value, related, source, prompt: question.prompt, yesHypothesis: question.yes, noHypothesis: question.no, yes: evidence.yes, no: evidence.no, text: source === 'written' ? consentedText.trim() : '', textConsent: source === 'written' && consentedText.trim().length > 0 };
}

export function makeFeedback(country: string, city: string, answers: readonly TrainingAnswer[], ranks: readonly Rank[]): Feedback {
    const best = ranks[0] ?? null;
    const cities = best === null ? [] : cityPrediction(best.place, answers).candidates;
    const predicted = cities[0] ?? null;
    return {
        schema: 1, version: version.version, modelRevision: '8b0ea66ab7b190bba77418ba03b67d69cfc9a1ee', country, city, answers,
        guesses: ranks.slice(0, 3).map(row => ({ country: row.place.iso2, score: row.score })),
        cityGuesses: cities.map(row => ({ city: row.city.name, score: row.score })),
        predictedCountry: best === null ? '' : best.place.iso2,
        predictedCity: predicted === null ? '' : predicted.city.name,
        consent: true, consentVersion: '2026-12-22'
    };
}

async function upload(endpoint: string, payload: Feedback | { outcome: ResultOutcome } | { receipt: string }): Promise<Response> {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:') throw new Error('Feedback requires HTTPS.');
    const response = await fetch(url, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Submission could not be sent.');
    return response;
}

export async function sendFeedback(endpoint: string, payload: Feedback): Promise<string> {
    const result = await readJson(await upload(endpoint, payload));
    if (!hasFields(result)) throw new Error('Missing withdrawal receipt.');
    const receipt = result.result ?? null;
    if (typeof receipt !== 'string') throw new Error('Missing withdrawal receipt.');
    return receipt;
}

export async function sendResult(endpoint: string, outcome: ResultOutcome): Promise<void> {
    await upload(endpoint, { outcome });
}

export async function withdrawFeedback(endpoint: string, receipt: string): Promise<void> {
    await upload(endpoint, { receipt });
}
