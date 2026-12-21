import { readFile, writeFile } from 'node:fs/promises';
import { learnFeedback } from '../src/learning.ts';
import { hasFields, type Json } from '../src/json.ts';

const parse: (text: string) => Json = JSON.parse;
const path = process.argv[2] ?? null;
if (path === null) throw new Error('Usage: bun scripts/learn-feedback.ts <consented-deduplicated-export.json>');
const records = parse(await readFile(path, 'utf8'));
const geography = parse(await readFile(new URL('../vendor/countrystatecity/src/countries-browser/data/countries.json', import.meta.url), 'utf8'));
if (!Array.isArray(records) || !Array.isArray(geography)) throw new Error('Expected arrays');
const countries = geography.filter(hasFields).flatMap(row => {
    const iso2 = row.iso2 ?? null;
    return typeof iso2 === 'string' ? [iso2] : [];
});
const output = learnFeedback(records, countries);
await writeFile(new URL('../src/data/learned-profiles.json', import.meta.url), JSON.stringify(output, null, 2) + '\n');
console.log('Aggregated ' + records.length + ' consented sessions');
