import snapshot from './data/learned-profiles.json';
import { questions, limit } from './questions.ts';
import type { Json } from './json.ts';
import { hasFields } from './json.ts';
import { cityNameKey, settlementProfiles } from './settlements.ts';

export interface Observation { count: number; yes: number }
export type TraitCounts = Record<string, Observation>;
export interface LearnedProfiles {
    schema: number;
    countries: Record<string, TraitCounts>;
    settlements: Record<string, TraitCounts>;
}

export const learned: LearnedProfiles = snapshot;

export function learnedTrait(baseline: number, observation: Observation | null): number {
    if (observation === null || observation.count < 10) return baseline;
    const prior = .5 + .29 * baseline;
    const mean = (prior * 20 + observation.yes) / (20 + observation.count);
    return Math.max(-1, Math.min(1, (mean - .5) / .29));
}

function incorporate(target: TraitCounts, answers: readonly Json[]): void {
    const seen = new Set<string>();
    for (const answer of answers) {
        if (!hasFields(answer)) throw new Error('Invalid feedback answer');
        const id = answer.questionId ?? null;
        const value = answer.value ?? null;
        if (typeof id !== 'string' || !questions.some(q => q.id === id) || seen.has(id) || typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid feedback score');
        seen.add(id);
        if (Math.abs(value - .5) < .1) continue;
        const stats = target[id] ?? { count: 0, yes: 0 };
        target[id] = { count: stats.count + 1, yes: stats.yes + value };
    }
}

function group(groups: Record<string, TraitCounts>, key: string): TraitCounts {
    const result = groups[key] ?? {};
    groups[key] = result;
    return result;
}

function collect(result: LearnedProfiles, row: Json, countries: readonly string[]): void {
    if (!hasFields(row)) throw new Error('Invalid feedback');
    const country = row.country ?? null;
    const city = row.city ?? null;
    const answers = row.answers ?? null;
    if ((row.schema ?? null) !== 1 || typeof country !== 'string' || !countries.includes(country) || typeof city !== 'string' || !Array.isArray(answers) || answers.length > limit) throw new Error('Invalid feedback record');
    incorporate(group(result.countries, country), answers);
    const matches = settlementProfiles(country).filter(candidate => cityNameKey(candidate.name) === cityNameKey(city));
    const match = matches.length === 1 ? (matches[0] ?? null) : null;
    if (match !== null) incorporate(group(result.settlements, match.id), answers);
}

function suppress(groups: Record<string, TraitCounts>): Record<string, TraitCounts> {
    return Object.fromEntries(Object.entries(groups).flatMap(([key, traits]) => {
        const retained = Object.fromEntries(Object.entries(traits).filter(([, stats]) => stats.count >= 10));
        return Object.keys(retained).length === 0 ? [] : [[key, retained]];
    }));
}

export function learnFeedback(records: readonly Json[], countries: readonly string[]): LearnedProfiles {
    const result: LearnedProfiles = { schema: 1, countries: {}, settlements: {} };
    for (const row of records) collect(result, row, countries);
    return { schema: 1, countries: suppress(result.countries), settlements: suppress(result.settlements) };
}
