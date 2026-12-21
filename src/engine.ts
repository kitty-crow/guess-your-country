import { questions, limit, type Question } from './questions.ts';
import { countrySeeds, citySeeds } from './profiles.ts';

export interface Place {
    iso2: string;
    name: string;
    capital: string;
}
export interface Answer {
    questionId: string;
    value: number;
}
export interface Rank {
    place: Place;
    score: number;
}

function tendency(code: string, questionId: string): number {
    const traits = countrySeeds[code] ?? {};
    const sign = traits[questionId] ?? 0;
    if (sign === 1) return .79;
    if (sign === -1) return .21;
    return .5;
}

export function rankCountries(places: readonly Place[], answers: readonly Answer[]): Rank[] {
    const weights = places.map(place => ({
        place,
        weight: answers.reduce((weight, answer) => {
            const p = tendency(place.iso2, answer.questionId);
            return weight * (answer.value * p + (1 - answer.value) * (1 - p)) * 2;
        }, 1)
    }));
    const total = weights.reduce((sum, row) => sum + row.weight, 0);
    return weights.map(row => ({ place: row.place, score: row.weight / total })).sort((a, b) => b.score - a.score);
}

export function nextQuestion(ranks: readonly Rank[], answers: readonly Answer[]): Question | null {
    const remaining = questions.filter(q => !answers.some(a => a.questionId === q.id));
    if (answers.length >= limit) return null;
    const weighted = remaining.map(q => {
        const mean = ranks.reduce((sum, row) => sum + row.score * tendency(row.place.iso2, q.id), 0);
        return { q, gain: ranks.reduce((sum, row) => sum + row.score * (tendency(row.place.iso2, q.id) - mean) ** 2, 0) };
    });
    const best = weighted.sort((a, b) => b.gain - a.gain)[0] ?? null;
    return best === null ? null : best.q;
}

export function canGuess(ranks: readonly Rank[], answers: readonly Answer[]): boolean {
    const decisive = answers.filter(a => a.value !== .5).length;
    const first = rankScore(ranks, 0);
    const second = rankScore(ranks, 1);
    return decisive >= 7 && first >= .65 && first > second * 3;
}

export function guessCity(place: Place, answers: readonly Answer[]): string {
    const candidates = citySeeds[place.iso2] ?? [];
    const ranked = candidates.map(city => ({
        name: city.name,
        score: answers.reduce((sum, answer) => sum + (city.traits[answer.questionId] ?? 0) * (answer.value * 2 - 1), 0)
    })).sort((a, b) => b.score - a.score);
    const best = ranked[0] ?? null;
    if (best !== null && best.score > 0) return best.name;
    return place.capital || 'Not enough evidence';
}

export function rankScore(ranks: readonly Rank[], index: number): number {
    const row = ranks[index] ?? null;
    return row === null ? 0 : row.score;
}
