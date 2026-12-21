import { climateEvidence, climateSource } from './climate.ts';
import metro from './data/metro-corpus.json';
import { questions } from './questions.ts';

export interface CorpusTrait {
    settlementId: string;
    questionId: string;
    value: number;
    source: string;
    year: number;
}

export function metroEvidence(): CorpusTrait[] {
    return metro.facts.map(fact => ({
        settlementId: fact.settlementId, questionId: 'metro',
        value: fact.firstListedMetroYear <= 2000 ? .55 : fact.firstListedMetroYear <= 2010 ? .3 : 0,
        source: metro.source, year: fact.firstListedMetroYear
    })).filter(fact => fact.value !== 0);
}

function indexTraits(traits: readonly CorpusTrait[]): Map<string, CorpusTrait[]> {
    const index = new Map<string, CorpusTrait[]>();
    for (const trait of traits) {
        const group = index.get(trait.settlementId) ?? [];
        group.push(trait);
        index.set(trait.settlementId, group);
    }
    return index;
}

export function baseCorpusEvidence(): CorpusTrait[] {
    return [...metroEvidence(), ...climateEvidence()];
}

let active = indexTraits(baseCorpusEvidence());

function escapeXml(value: string): string {
    return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function corpusXml(traits: readonly CorpusTrait[]): string {
    const entries = traits.map(trait => '  <trait settlement="' + escapeXml(trait.settlementId) + '" question="' + escapeXml(trait.questionId) + '" value="' + trait.value + '" year="' + trait.year + '" source="' + escapeXml(trait.source) + '"/>');
    return '<?xml version="1.0" encoding="UTF-8"?>\n<settlement-evidence schema="1">\n' + entries.join('\n') + '\n</settlement-evidence>\n';
}

function readTrait(node: Element): CorpusTrait | null {
    const settlementId = node.getAttribute('settlement') ?? '';
    const questionId = node.getAttribute('question') ?? '';
    const value = Number(node.getAttribute('value') ?? 'NaN');
    const year = Number(node.getAttribute('year') ?? 'NaN');
    const source = node.getAttribute('source') ?? '';
    if (!/^un:\d+$/.test(settlementId) || !questions.some(q => q.id === questionId) || !Number.isFinite(value) || Math.abs(value) > 1 || !Number.isInteger(year) || !(source.startsWith('https://en.wikipedia.org/') || source === climateSource)) return null;
    return { settlementId, questionId, value, source, year };
}

export function parseCorpus(xml: string): CorpusTrait[] {
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    if (document.querySelector('parsererror') || document.documentElement.tagName !== 'settlement-evidence' || document.documentElement.getAttribute('schema') !== '1') throw new Error('Invalid settlement evidence');
    return Array.from(document.querySelectorAll('trait')).flatMap(node => {
        const trait = readTrait(node);
        return trait === null ? [] : [trait];
    });
}

export function setCorpusEvidence(traits: readonly CorpusTrait[]): void {
    active = indexTraits(traits);
}

export async function loadCorpus(): Promise<void> {
    const response = await fetch(new URL('./settlement-corpus.xml', import.meta.url), { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Settlement evidence unavailable');
    const parsed = parseCorpus(await response.text());
    if (parsed.length > 0) setCorpusEvidence(parsed);
}

export function corpusTraits(settlementId: string): Readonly<Record<string, number>> {
    const result: Record<string, number> = {};
    for (const trait of active.get(settlementId) ?? []) {
        const previous = result[trait.questionId] ?? 0;
        // Conflicting source statements must not be silently accumulated.
        result[trait.questionId] = previous * trait.value < 0 ? 0 : Math.abs(previous) >= Math.abs(trait.value) ? previous : trait.value;
    }
    return result;
}
