import { questions, limit, type Question } from './questions.ts';
import { countrySeeds } from './profiles.ts';
import { settlementProfiles, settlementTendency, type SettlementProfile } from './settlements.ts';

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
    if (questionId === 'urbanextent' || questionId === 'urbandensity') return .5 + .29 * settlementTendency(code, questionId);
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
    const cityGroups = ranks.slice(0, 6).map(row => ({ countryScore: row.score, cities: rankCities(row.place, answers) }));
    const weighted = remaining.map(q => {
        const mean = ranks.reduce((sum, row) => sum + row.score * tendency(row.place.iso2, q.id), 0);
        const countryGain = ranks.reduce((sum, row) => sum + row.score * (tendency(row.place.iso2, q.id) - mean) ** 2, 0);
        const cityGain = cityGroups.reduce((sum, group) => sum + group.countryScore ** 2 * cityQuestionGain(group.cities, q.id), 0);
        return { q, gain: countryGain + cityGain };
    });
    const best = weighted.sort((a, b) => b.gain - a.gain)[0] ?? null;
    return best === null ? null : best.q;
}

function cityQuestionGain(cities: readonly CityRank[], questionId: string): number {
    const weights = cities.map(row => Math.exp(row.score));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (!total) return 0;
    const p = (row: CityRank): number => .5 + .29 * (row.city.traits[questionId] ?? 0);
    const mean = cities.reduce((sum, row, i) => sum + (weights[i] ?? 0) * p(row) / total, 0);
    return cities.reduce((sum, row, i) => sum + (weights[i] ?? 0) * (p(row) - mean) ** 2 / total, 0);
}

export function canGuess(ranks: readonly Rank[], answers: readonly Answer[]): boolean {
    const decisive = answers.filter(a => a.value !== .5).length;
    const first = rankScore(ranks, 0);
    const second = rankScore(ranks, 1);
    return decisive >= 7 && first >= .65 && first > second * 3;
}

export interface CityRank {
    city: SettlementProfile;
    score: number;
}
export function rankCities(place: Place, answers: readonly Answer[]): CityRank[] {
    return settlementProfiles(place.iso2).map(city => ({
        city,
        score: answers.reduce((sum, answer) => sum + (city.traits[answer.questionId] ?? 0) * (answer.value * 2 - 1), 0)
    })).sort((a, b) => b.score - a.score);
}

export function guessCity(place: Place, answers: readonly Answer[]): string {
    const ranks = rankCities(place, answers);
    const best = ranks[0] ?? null;
    const next = ranks[1] ?? null;
    // A population-only or tied result is not a meaningful city guess.
    if (best === null || best.score < 1 || (next !== null && best.score - next.score < .5)) return 'Not enough evidence';
    return best.city.name;
}

export function rankScore(ranks: readonly Rank[], index: number): number {
    const row = ranks[index] ?? null;
    return row === null ? 0 : row.score;
}
