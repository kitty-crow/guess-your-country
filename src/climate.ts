import climate from './data/climate-corpus.json';
import type { CorpusTrait } from './corpus.ts';

export const climateSource = climate.source;
const classifications = ['', 'Af', 'Am', 'Aw', 'BWh', 'BWk', 'BSh', 'BSk', 'Csa', 'Csb', 'Csc', 'Cwa', 'Cwb', 'Cwc', 'Cfa', 'Cfb', 'Cfc', 'Dsa', 'Dsb', 'Dsc', 'Dsd', 'Dwa', 'Dwb', 'Dwc', 'Dwd', 'Dfa', 'Dfb', 'Dfc', 'Dfd', 'ET', 'EF'];
const weight = .25;

function climateSignals(code: number | null): Readonly<Record<string, number>> {
    const label = code === null ? '' : classifications[code] ?? '';
    if (!label) return {};
    const tropical = label.startsWith('A');
    const continental = label.startsWith('D');
    const polar = label.startsWith('E');
    const temperate = label.startsWith('C') || continental;
    return {
        coldwinter: continental || polar ? weight : tropical ? -weight : 0,
        dryseason: label === 'Af' || (temperate && label.charAt(1) === 'f') ? -weight : label === 'Am' || label === 'Aw' || (temperate && (label.charAt(1) === 's' || label.charAt(1) === 'w')) ? weight : 0,
        hotseason: tropical || label.endsWith('h') || (temperate && label.endsWith('a')) ? weight : polar || temperate ? -weight : 0
    };
}

export function stableClimateTraits(earlier: number | null, later: number | null): Readonly<Record<string, number>> {
    const first = climateSignals(earlier);
    const second = climateSignals(later);
    return Object.fromEntries(Object.entries(first).filter(([id, value]) => value !== 0 && (second[id] ?? 0) === value));
}

export function climateEvidence(): CorpusTrait[] {
    return climate.facts.flatMap(fact => Object.entries(stableClimateTraits(fact.earlier, fact.later)).map(([questionId, value]) => ({
        settlementId: fact.settlementId, questionId, value, source: climateSource, year: 2020
    })));
}
