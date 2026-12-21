import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { settlements, cityNameKey } from '../src/settlements.ts';

const source = 'https://en.wikipedia.org/w/index.php?title=List_of_metro_systems&oldid=1392688347';
const revision = 1392688347;
interface Cell { text: string; span: number }
interface Metro { city: string; country: string; opened: number }
const rows: Cell[][] = [];
let current: Cell[] = [];
let cell: Cell | null = null;

async function parseTable(input: string): Promise<void> {
    const page = new HTMLRewriter()
        .on('table#mwqw tr', {
            element(row) {
                current = [];
                row.onEndTag(() => { rows.push(current); });
            }
        })
        .on('table#mwqw tr > td, table#mwqw tr > th', {
            element(node) {
                const next = { text: '', span: Number(node.getAttribute('rowspan') ?? 1) };
                cell = next;
                node.onEndTag(() => { current.push(next); cell = null; });
            },
            text(chunk) { if (cell !== null) cell.text += chunk.text; }
        });
    await page.transform(new Response(input)).text();
}

function metroRows(): Metro[] {
    const spans = new Map<number, Cell>();
    const metros: Metro[] = [];
    for (const row of rows.slice(1)) {
        const cells: Cell[] = [];
        let index = 0;
        for (let column = 0; column < 8; column += 1) {
            const prior = spans.get(column) ?? null;
            const incoming = row[index] ?? null;
            const next = prior ?? incoming;
            if (next === null) throw new Error('Incomplete metro table row');
            cells.push(next);
            if (prior === null) index += 1;
            if (next.span > 1) spans.set(column, { ...next, span: next.span - 1 });
            else spans.delete(column);
        }
        const cityCell = cells[1] ?? { text: '', span: 1 };
        const countryCell = cells[2] ?? { text: '', span: 1 };
        const yearCell = cells[3] ?? { text: '', span: 1 };
        const city = (cityCell.text.split('[')[0] ?? '').trim();
        const country = (countryCell.text.split('[')[0] ?? '').trim();
        const years = yearCell.text.match(/\b\d{4}\b/) ?? [];
        const opened = Number(years[0] ?? 0);
        if (city && country && opened >= 1800 && opened <= 2026) metros.push({ city, country, opened });
    }
    return metros;
}

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
const aliases: Readonly<Record<string, string>> = { 'United States': 'US', 'United Kingdom': 'GB', 'South Korea': 'KR', 'North Korea': 'KP', 'Taiwan': 'TW', 'Hong Kong': 'HK', 'Russia': 'RU', 'Turkey': 'TR', 'Vietnam': 'VN', 'Iran': 'IR' };
function sameCountry(name: string, code: string): boolean {
    const displayName = countryNames.of(code) ?? '';
    return (aliases[name] ?? '') === code || displayName === name;
}

const path = process.argv[2] ?? null;
if (path === null) throw new Error('Usage: bun scripts/import-metro-corpus.ts <Wikipedia revision HTML>');
const input = await readFile(path, 'utf8');
if (!input.includes('wgRevisionId":' + revision)) throw new Error('Expected Wikipedia revision ' + revision);
await parseTable(input);
if (rows.length < 200) throw new Error('Metro table missing');
const metros = metroRows();
const facts = settlements.flatMap(row => {
    const matches = metros.filter(metro => sameCountry(metro.country, row.country) && cityNameKey(metro.city) === cityNameKey(row.name));
    const earliest = matches.sort((a, b) => a.opened - b.opened)[0] ?? null;
    return earliest === null ? [] : [{ settlementId: 'un:' + row.id, city: row.name, country: row.country, firstListedMetroYear: earliest.opened }];
});
const output = { source, revision, sourceSha256: createHash('sha256').update(input).digest('hex'), facts };
await writeFile(new URL('../src/data/metro-corpus.json', import.meta.url), JSON.stringify(output, null, 2) + '\n');
console.log(facts.length + ' matched settlements');
