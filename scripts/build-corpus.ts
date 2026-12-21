import { fileURLToPath } from 'node:url';
import { corpusXml, metroEvidence } from '../src/corpus.ts';
import { settlements } from '../src/settlements.ts';
import { cachedWikipediaEvidence, distilWikipedia } from './wikipedia-nlp.ts';
import { saveSnapshot, sha, writeChanged } from './corpus-cache.ts';

const countries = new Intl.DisplayNames(['en'], { type: 'region' });
const refresh = process.argv.includes('--refresh');
const size = Number(process.argv[process.argv.indexOf('--refresh') + 1] ?? 100);
if (refresh && (!Number.isInteger(size) || size < 1 || size > 500)) throw new Error('Expected refresh count 1 to 500');
const traits = metroEvidence();
if (refresh) {
    const targets = settlements.slice(0, size).map(row => {
        const matches = row.name.match(/\(([^)]+)\)$/) ?? [];
        return { id: 'un:' + row.id, title: matches[1] ?? row.name, country: countries.of(row.country) ?? row.country };
    });
    traits.push(...await distilWikipedia(targets));
} else {
    traits.push(...await cachedWikipediaEvidence());
}
const xml = corpusXml(traits.sort((a, b) => a.settlementId.localeCompare(b.settlementId) || a.questionId.localeCompare(b.questionId) || a.source.localeCompare(b.source)));
const path = fileURLToPath(new URL('../dist/settlement-corpus.xml', import.meta.url));
const changed = await writeChanged(path, xml);
await writeChanged(fileURLToPath(new URL('../dist/settlement-corpus.manifest.json', import.meta.url)), JSON.stringify({ schema: 1, sha256: sha(xml), traits: traits.length }, null, 2) + '\n');
console.log((changed ? 'Wrote ' : 'Reused ') + traits.length + ' settlement evidence parameters; SHA-256 ' + sha(xml));

if (process.argv.includes('--snapshot')) console.log(await saveSnapshot() ? 'Saved corpus baseline' : 'Corpus baseline unchanged');
