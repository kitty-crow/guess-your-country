import type { TraitEvidence } from './evidence.ts';
import { learned, learnedTrait } from './learning.ts';
import { questions, limit, type Question } from './questions.ts';
import { countrySeeds } from './profiles.ts';
import { settlementProfiles, type SettlementProfile } from './settlements.ts';

export interface Place {
    iso2: string;
    name: string;
    capital: string;
    region: string;
}
export interface EnrichedAnswer extends TraitEvidence { related: readonly TraitEvidence[]; }
export type Answer = TraitEvidence | EnrichedAnswer;

export function observations(answers: readonly Answer[]): TraitEvidence[] {
    const traits = new Map<string, TraitEvidence>();
    for (const answer of answers) {
        const related = 'related' in answer ? answer.related : [];
        for (const trait of related) {
            if (!traits.has(trait.questionId)) traits.set(trait.questionId, trait);
        }
        if (answer.value !== .5) traits.set(answer.questionId, { questionId: answer.questionId, value: answer.value });
    }
    return [...traits.values()];
}
export interface Rank {
    place: Place;
    score: number;
}
export interface Hypothesis {
    place: Place;
    city: SettlementProfile | null;
    prior: number;
}
export interface HypothesisRank {
    hypothesis: Hypothesis;
    score: number;
}
export interface BinarySplit {
    question: Question;
    yesMass: number;
    noMass: number;
    gain: number;
    yes: readonly HypothesisRank[];
    no: readonly HypothesisRank[];
}

function candidatesFor(place: Place, countryPrior: number): Hypothesis[] {
    const cities = settlementProfiles(place.iso2);
    if (!cities.length) return [{ place, city: null, prior: countryPrior }];
    const cityPrior = countryPrior * .5 / cities.length;
    return [{ place, city: null, prior: countryPrior * .5 }, ...cities.map(city => ({ place, city, prior: cityPrior }))];
}

export function hypotheses(places: readonly Place[]): Hypothesis[] {
    return places.flatMap(place => candidatesFor(place, 1 / places.length));
}

// A city-specific observation overrides the national observation; missing
// traits remain neutral. Do not treat national evidence as uniquely local.
function characteristic(hypothesis: Hypothesis, questionId: string): number {
    const national = countrySeeds[hypothesis.place.iso2] ?? {};
    const local: Readonly<Record<string, number>> = hypothesis.city === null ? {} : hypothesis.city.traits;
    const baseline = local[questionId] ?? (national[questionId] ?? 0);
    const country = learned.countries[hypothesis.place.iso2] ?? {};
    const city = hypothesis.city === null ? {} : (learned.settlements[hypothesis.city.id] ?? {});
    const cityObservation = city[questionId] ?? null;
    if (cityObservation !== null) return learnedTrait(baseline, cityObservation);
    if (questionId in local) return baseline;
    return learnedTrait(baseline, country[questionId] ?? null);
}

export function branchProbability(hypothesis: Hypothesis, questionId: string): number {
    return .5 + .29 * characteristic(hypothesis, questionId);
}

export function rankHypotheses(places: readonly Place[], answers: readonly Answer[]): HypothesisRank[] {
    const traits = observations(answers);
    const rows = hypotheses(places).map(hypothesis => ({
        hypothesis,
        weight: traits.reduce((weight, answer) => {
            const yes = branchProbability(hypothesis, answer.questionId);
            return weight * (answer.value * yes + (1 - answer.value) * (1 - yes)) * 2;
        }, hypothesis.prior)
    }));
    const total = rows.reduce((sum, row) => sum + row.weight, 0);
    return rows.map(row => ({ hypothesis: row.hypothesis, score: row.weight / total })).sort((a, b) => b.score - a.score);
}

export function rankCountries(places: readonly Place[], answers: readonly Answer[]): Rank[] {
    const totals = new Map<string, number>();
    for (const row of rankHypotheses(places, answers)) {
        const code = row.hypothesis.place.iso2;
        totals.set(code, (totals.get(code) ?? 0) + row.score);
    }
    return places.map(place => ({ place, score: totals.get(place.iso2) ?? 0 })).sort((a, b) => b.score - a.score);
}

function entropy(p: number): number {
    if (p <= 0 || p >= 1) return 0;
    return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}

// Each decision node has two branches. Their masses include unknown profiles
// on both sides rather than permanently removing them after one answer.
export function splitHypotheses(rows: readonly HypothesisRank[], question: Question): BinarySplit {
    const yesMass = rows.reduce((sum, row) => sum + row.score * branchProbability(row.hypothesis, question.id), 0);
    const residual = rows.reduce((sum, row) => sum + row.score * entropy(branchProbability(row.hypothesis, question.id)), 0);
    const noMass = rows.length === 0 ? 0 : 1 - yesMass;
    const yes = rows.map(row => ({ hypothesis: row.hypothesis, score: row.score * branchProbability(row.hypothesis, question.id) / yesMass }));
    const no = rows.map(row => ({ hypothesis: row.hypothesis, score: row.score * (1 - branchProbability(row.hypothesis, question.id)) / noMass }));
    return { question, yesMass, noMass, gain: Math.max(0, entropy(yesMass) - residual), yes, no };
}

// Focus on distinguishing settlements once one country is clearly ahead.
function localRows(rows: readonly HypothesisRank[], ranks: readonly Rank[]): HypothesisRank[] {
    const first = ranks[0] ?? null;
    if (first === null || first.score < .35 || first.score < 2 * rankScore(ranks, 1)) return [];
    const local = rows.filter(row => row.hypothesis.place.iso2 === first.place.iso2 && row.hypothesis.city !== null);
    if (local.length < 2) return [];
    const mass = local.reduce((total, row) => total + row.score, 0);
    return local.map(row => ({ ...row, score: row.score / mass }));
}

export function nextSplit(ranks: readonly Rank[], answers: readonly Answer[]): BinarySplit | null {
    if (answers.length >= limit || ranks.length === 0) return null;
    const known = new Set([...answers, ...observations(answers)].map(answer => answer.questionId));
    const remaining = questions.filter(q => !known.has(q.id));
    const rows = rankHypotheses(ranks.map(row => row.place), answers);
    const local = localRows(rows, ranks);
    const focus = local.length ? Math.min(.85, rankScore(ranks, 0)) : 0;
    const best = remaining.map(q => {
        const split = splitHypotheses(rows, q);
        const priority = split.gain * (1 - focus) + (local.length ? focus * splitHypotheses(local, q).gain : 0);
        return { split, priority };
    }).sort((a, b) => b.priority - a.priority)[0] ?? null;
    return best === null || best.priority < .001 ? null : best.split;
}

export function nextQuestion(ranks: readonly Rank[], answers: readonly Answer[]): Question | null {
    const best = nextSplit(ranks, answers);
    return best === null ? null : best.question;
}

export function canGuess(ranks: readonly Rank[], answers: readonly Answer[]): boolean {
    const decisive = observations(answers).filter(a => Math.abs(a.value - .5) >= .1).length;
    const first = rankScore(ranks, 0);
    const second = rankScore(ranks, 1);
    const best = ranks[0] ?? null;
    return best !== null && decisive >= 7 && first >= .65 && first > second * 3 && guessCity(best.place, answers) !== 'Not enough evidence';
}

export interface CityRank {
    city: SettlementProfile;
    score: number;
}

function cityRank(row: HypothesisRank): CityRank[] {
    const city = row.hypothesis.city;
    return city === null ? [] : [{ city, score: row.score }];
}

export function rankCities(place: Place, answers: readonly Answer[]): CityRank[] {
    return rankHypotheses([place], answers).flatMap(cityRank)
        .sort((a, b) => b.score - a.score || b.city.population - a.city.population);
}

export interface CityPrediction {
    candidates: readonly CityRank[];
    unprofiledScore: number;
    status: 'confident' | 'tentative' | 'tied' | 'unprofiled';
}

export function cityPrediction(place: Place, answers: readonly Answer[]): CityPrediction {
    const ranks = rankCities(place, answers);
    const best = ranks[0] ?? null;
    const next = ranks[1] ?? null;
    const unprofiledScore = Math.max(0, 1 - ranks.reduce((total, row) => total + row.score, 0));
    const candidates = ranks.slice(0, 3);
    if (best === null) return { candidates, unprofiledScore, status: 'unprofiled' };
    if (next !== null && next.score >= best.score * .95) return { candidates, unprofiledScore, status: 'tied' };
    const confident = next !== null && best.score >= .5 && best.score >= next.score * 2;
    return { candidates, unprofiledScore, status: confident ? 'confident' : 'tentative' };
}

// Strict confidence is only required for early stopping and the conservative
// release benchmark. Final results always show the ranked candidates.
export function guessCity(place: Place, answers: readonly Answer[]): string {
    const prediction = cityPrediction(place, answers);
    const best = prediction.candidates[0] ?? null;
    return prediction.status === 'confident' && best !== null ? best.city.name : 'Not enough evidence';
}

export function rankScore(ranks: readonly Rank[], index: number): number {
    const row = ranks[index] ?? null;
    return row === null ? 0 : row.score;
}

// Report the real profile likelihood changes for the answer, not a generated explanation.
export interface EvidenceTrace {
    supported: readonly string[];
    weakened: readonly string[];
    regions: readonly string[];
}

export function traceEvidence(places: readonly Place[], previous: readonly Answer[], answer: Answer): EvidenceTrace {
    const before = rankCountries(places, previous);
    const after = rankCountries(places, [...previous, answer]);
    const prior = new Map(before.map(row => [row.place.iso2, row.score]));
    const changes = after.map(row => ({ place: row.place, change: row.score - (prior.get(row.place.iso2) ?? 0) }));
    const supporting = changes.filter(row => row.change > 1e-9).sort((a, b) => b.change - a.change);
    const regions = [...new Set(supporting.slice(0, 8).map(row => row.place.region).filter(Boolean))].slice(0, 3);
    const supported = supporting.slice(0, 3).map(row => row.place.name);
    const weakened = changes.filter(row => row.change < -1e-9).sort((a, b) => a.change - b.change).slice(0, 3).map(row => row.place.name);
    if (supported.length === 0 && weakened.length === 0) return traceSettlements(places, previous, answer);
    return { supported, weakened, regions };
}

function traceSettlements(places: readonly Place[], previous: readonly Answer[], answer: Answer): EvidenceTrace {
    const before = rankHypotheses(places, previous).flatMap(cityRank);
    const after = rankHypotheses(places, [...previous, answer]).flatMap(cityRank);
    const prior = new Map(before.map(row => [row.city.id, row.score]));
    const changes = after.map(row => ({ name: row.city.name, change: row.score - (prior.get(row.city.id) ?? 0) }));
    const supported = changes.filter(row => row.change > 1e-9).sort((a, b) => b.change - a.change).slice(0, 3).map(row => row.name);
    const weakened = changes.filter(row => row.change < -1e-9).sort((a, b) => a.change - b.change).slice(0, 3).map(row => row.name);
    return { supported, weakened, regions: [] };
}
