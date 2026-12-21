import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';

const source = 'https://population.un.org/wup/assets/Download/Cities/WUP2025-DB-DEGURBA-Cities-Population-Surface-Data.csv.gz';
const expectedSha = 'e9c9b41e374d776a9983e39bab54755405cecc263134db68ee706049294cd114';
const worldPopulation = 8_200_000_000;

interface Settlement {
    id: number;
    country: string;
    name: string;
    population: number;
    areaKm2: number;
    density: number;
    latitude: number;
    longitude: number;
}

function csvFields(line: string): string[] {
    return Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g), match =>
        (match[1] ?? (match[2] ?? '')).replaceAll('""', '"'));
}

function field(fields: readonly string[], columns: readonly string[], name: string): string {
    const value = fields[columns.indexOf(name)] ?? null;
    if (value === null) throw new Error('Missing UN column: ' + name);
    return value;
}

function parseSettlement(fields: readonly string[], columns: readonly string[]): Settlement {
    const get = (name: string): string => field(fields, columns, name);
    const row = {
        id: Number(get('City_Code')),
        country: get('ISO2_Code'),
        name: get('City_Name'),
        population: Math.round(Number(get('Pop')) * 1000),
        areaKm2: Number(get('AREA_km2')),
        density: Number(get('Pop_density')),
        latitude: Number(get('PWCent_Latitude')),
        longitude: Number(get('PWCent_Longitude'))
    };
    if (!Number.isInteger(row.id) || !/^[A-Z]{2}$/.test(row.country) || !row.name || !Number.isFinite(row.population) || row.population <= 0 || row.areaKm2 <= 0 || row.density <= 0 || !Number.isFinite(row.latitude) || Math.abs(row.latitude) > 90 || !Number.isFinite(row.longitude) || Math.abs(row.longitude) > 180) throw new Error('Invalid settlement: ' + row.name);
    return row;
}

async function checksum(path: string): Promise<string> {
    return createHash('sha256').update(await readFile(path)).digest('hex');
}

async function readSettlements(path: string): Promise<Settlement[]> {
    const input = createReadStream(path).pipe(createGunzip());
    const lines = createInterface({ input, crlfDelay: Infinity });
    let columns: string[] = [];
    const rows: Settlement[] = [];
    for await (const line of lines) {
        const fields = csvFields(line.replace(/^\uFEFF/, ''));
        if (!columns.length) { columns = fields; continue; }
        if (field(fields, columns, 'Year') !== '2025' || !field(fields, columns, 'Pop')) continue;
        rows.push(parseSettlement(fields, columns));
    }
    return rows.sort((a, b) => b.population - a.population || a.id - b.id);
}

function coverage(rows: readonly Settlement[], count: number) {
    const population = rows.slice(0, count).reduce((total, row) => total + row.population, 0);
    return { count, population, worldShare: population / worldPopulation };
}

const path = process.argv[2] ?? null;
if (!path) throw new Error('Usage: bun scripts/import-settlements.ts <UN WUP 2025 city CSV.gz>');
if (await checksum(path) !== expectedSha) throw new Error('Dataset checksum does not match the pinned source.');
const rows = await readSettlements(path);
if (new Set(rows.map(row => row.id)).size !== rows.length || rows.length < 3000) throw new Error('Invalid city catalogue.');
const phases = [100, 300, 500, 1000, 1600, 2000, 3000];
const top = rows.slice(0, 3000);
const result = {
    source, sourceSha256: expectedSha, year: 2025, worldPopulation,
    phases: phases.map(count => coverage(rows, count)),
    settlements: top
};
await writeFile(new URL('../src/data/settlements-2025.json', import.meta.url),
    JSON.stringify({ ...result, settlements: [] }).replace('"settlements":[]', '"settlements":[\n' + top.map(row => JSON.stringify(row)).join(',\n') + '\n]') + '\n');
console.log(result.phases);
