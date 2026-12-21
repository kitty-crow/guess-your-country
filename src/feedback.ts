import type { Answer, Rank } from './engine.ts';

export interface Feedback {
    schema: 1;
    version: string;
    country: string;
    city: string;
    answers: readonly Answer[];
    guesses: readonly { country: string; score: number }[];
}

export function makeFeedback(country: string, city: string, answers: readonly Answer[], ranks: readonly Rank[]): Feedback {
    return { schema: 1, version: '0.1.0', country, city, answers, guesses: ranks.slice(0, 3).map(row => ({ country: row.place.iso2, score: row.score })) };
}

export async function sendFeedback(endpoint: string, payload: Feedback): Promise<void> {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:') throw new Error('Feedback requires HTTPS.');
    const response = await fetch(url, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error('Feedback could not be sent.');
}
