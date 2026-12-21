import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import dataset from '../src/data/settlements-2025.json';

const source = 'https://doi.org/10.6084/m9.figshare.21789074.v1';
const sourceSha256 = 'd37b8d05b39b96e7cf6e9007b024c7d1ab301d6668409e3e792962a2408fc05d';
const path = process.argv[2] ?? null;
if (path === null) throw new Error('Usage: bun scripts/import-climate-corpus.ts <Köppen-Geiger archive.zip>');
if (createHash('sha256').update(await readFile(path)).digest('hex') !== sourceSha256) throw new Error('Climate archive checksum mismatch');

function points(latitude: number, longitude: number): number[][] {
    return [[longitude, latitude], [longitude + .02, latitude], [longitude - .02, latitude], [longitude, latitude + .02], [longitude, latitude - .02]];
}

function consensus(values: number[]): number | null {
    const counts = new Map<number, number>();
    for (const value of values) {
        if (Number.isInteger(value) && value >= 1 && value <= 30) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    for (const [value, count] of counts) if (count >= 3) return value;
    return null;
}

async function sample(directory: string, period: string): Promise<(number | null)[]> {
    const member = period + '/koppen_geiger_0p00833333.tif';
    const extracted = spawnSync('unzip', ['-p', path ?? '', member], { maxBuffer: 32 * 1024 * 1024 });
    if (extracted.status !== 0) throw new Error('Cannot extract ' + member);
    const raster = join(directory, period + '.tif');
    await writeFile(raster, extracted.stdout);
    const coordinates = dataset.settlements.flatMap(row => points(row.latitude, row.longitude)).map(point => point.join(' ')).join('\n') + '\n';
    const result = spawnSync('gdallocationinfo', ['-wgs84', '-valonly', raster], { input: coordinates, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
    if (result.status !== 0) throw new Error('GDAL sampling failed: ' + result.stderr);
    const values = result.stdout.replace(/\r?\n$/, '').split(/\r?\n/).map(Number);
    if (values.length !== dataset.settlements.length * 5) throw new Error('Unexpected raster sample count: ' + values.length);
    return dataset.settlements.map((_, index) => consensus(values.slice(index * 5, index * 5 + 5)));
}

const directory = await mkdtemp(join(tmpdir(), 'guess-climate-'));
try {
    const earlier = await sample(directory, '1961_1990');
    const later = await sample(directory, '1991_2020');
    const facts = dataset.settlements.map((row, index) => ({ settlementId: 'un:' + row.id, earlier: earlier[index] ?? null, later: later[index] ?? null }));
    const metadata = JSON.stringify({ source, sourceSha256, periods: ['1961–1990', '1991–2020'], facts: [] });
    const output = metadata.replace('"facts":[]', '"facts":[\n' + facts.map(fact => JSON.stringify(fact)).join(',\n') + '\n]') + '\n';
    await writeFile(new URL('../src/data/climate-corpus.json', import.meta.url), output);
    console.log(facts.filter(fact => fact.earlier !== null && fact.later !== null).length + ' settlements with both historical climate classes');
} finally {
    await rm(directory, { recursive: true, force: true });
}
