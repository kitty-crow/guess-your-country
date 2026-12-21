import { climateEvidence, stableClimateTraits } from '../src/climate.ts';
import { expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { baseCorpusEvidence, corpusTraits, corpusXml, metroEvidence, setCorpusEvidence } from '../src/corpus.ts';
import { cachedContent, cachedRevision, mergeManifests, sha, writeChanged, type CacheEntry } from '../scripts/corpus-cache.ts';
import { retryDelay } from '../scripts/wiki-api.ts';
import { learnedTrait, learnFeedback } from '../src/learning.ts';

test('the corpus uses dated evidence without assigning recent metro openings to childhood', () => {
    expect(metroEvidence().length).toBeGreaterThan(90);
    expect(corpusTraits('un:6030').metro ?? null).toBe(.55);
    expect(corpusTraits('un:5590').metro ?? null).toBeNull();
    expect(corpusXml(metroEvidence())).toContain('&amp;oldid=');
});

test('revision and content hashes invalidate cache when the extractor changes', () => {
    const entry: CacheEntry = { title: 'Tokyo', country: 'Japan', revision: 123, contentSha: sha('same text'), extractorSha: sha('extractor'), evidenceSha: sha('[]'), traits: [] };
    expect(cachedRevision(entry, 'Tokyo', 'Japan', 123, entry.extractorSha)).toBe(true);
    expect(cachedRevision(entry, 'Tokyo', 'Japan', 124, entry.extractorSha)).toBe(false);
    expect(cachedContent(entry, 'Tokyo', 'Japan', sha('same text'), entry.extractorSha)).toBe(true);
    expect(cachedContent(entry, 'Tokyo', 'Japan', sha('same text'), sha('updated'))).toBe(false);
});

test('unchanged corpus output is not rewritten', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'guess-corpus-'));
    try {
        const path = join(dir, 'corpus.xml');
        expect(await writeChanged(path, '<corpus/>')).toBe(true);
        const before = await stat(path);
        expect(await writeChanged(path, '<corpus/>')).toBe(false);
        expect((await stat(path)).mtimeMs).toBe(before.mtimeMs);
        expect(await writeChanged(path, '<updated/>')).toBe(true);
        expect(await readFile(path, 'utf8')).toBe('<updated/>');
    } finally { await rm(dir, { recursive: true, force: true }); }
});

test('consented corrections accumulate only decisive answers with minimum group size', () => {
    const record = { schema: 1, country: 'JP', city: 'Tokyo', answers: [{ questionId: 'water', value: .1 }, { questionId: 'snow', value: .5 }] };
    expect(learnFeedback(Array.from({ length: 9 }, () => record), ['JP']).countries).toEqual({});
    const output = learnFeedback(Array.from({ length: 10 }, () => record), ['JP']);
    const country = output.countries.JP ?? {};
    const water = country.water ?? null;
    expect(water === null ? 0 : water.count).toBe(10);
    expect(country.snow ?? null).toBeNull();
    expect(learnedTrait(.5, water)).toBeLessThan(.5);
    expect(Object.keys(output.settlements)).toContain('un:6030');
});

test('the same source-derived evidence can be installed in the browser and evaluation', () => {
    const baseline = baseCorpusEvidence();
    try {
        setCorpusEvidence([...baseline, { settlementId: 'un:6030', questionId: 'snow', value: -.2, source: 'https://en.wikipedia.org/w/index.php?oldid=123', year: 2025 }]);
        expect(corpusTraits('un:6030').snow ?? null).toBe(-.2);
    } finally { setCorpusEvidence(baseline); }
});

test('older restored caches retain missing or newer committed evidence', () => {
    const entry: CacheEntry = { title: 'Tokyo', country: 'Japan', revision: 123, contentSha: sha('same text'), extractorSha: sha('extractor'), evidenceSha: sha('[]'), traits: [] };
    const merged = mergeManifests({ a: entry, b: entry }, { a: { ...entry, revision: 122 }, c: { ...entry, revision: 124 } });
    expect((merged.a ?? entry).revision).toBe(123);
    expect(Object.keys(merged).sort()).toEqual(['a', 'b', 'c']);
    expect((merged.c ?? entry).revision).toBe(124);
    const old = { ...entry, extractorSha: sha('old extractor') };
    const current = mergeManifests({ a: entry }, { a: old }, entry.extractorSha);
    expect((current.a ?? old).extractorSha).toBe(entry.extractorSha);
});

test('Wikipedia retry delay honours the server and increases on repeated limits', () => {
    expect(retryDelay('120', 0)).toBe(120_000);
    expect(retryDelay(null, 1)).toBe(120_000);
    expect(retryDelay('1', 2)).toBe(240_000);
});

test('historical climate evidence is neutral when periods disagree or a location is unresolved', () => {
    expect(stableClimateTraits(1, 3)).toEqual({ coldwinter: -.25, hotseason: .25 });
    expect(stableClimateTraits(25, 26)).toEqual({ coldwinter: .25, dryseason: -.25 });
    expect(stableClimateTraits(null, 1)).toEqual({});
    expect(climateEvidence().length).toBeGreaterThan(5000);
    expect(corpusTraits('un:5590').coldwinter ?? null).toBe(-.25);
});
