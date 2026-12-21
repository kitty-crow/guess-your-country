import { loadCorpus } from './corpus.ts';
import type { Place } from './engine.ts';
import { readJson, hasFields, type Json } from './json.ts';

export interface IState {
    id: number;
    name: string;
    iso2: string;
}
export interface ICity {
    id: number;
    name: string;
}

const directory = new URL('../geography/', import.meta.url);

async function loadRows(path: string): Promise<Json[]> {
    const response = await fetch(new URL(path, directory), { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Location data unavailable.');
    const result = await readJson(response);
    if (!Array.isArray(result)) throw new Error('Invalid location data.');
    return result;
}

function toPlace(row: Json): Place[] {
    if (!hasFields(row)) return [];
    const iso2 = row.iso2 ?? null;
    const name = row.name ?? null;
    const capital = row.capital ?? '';
    if (typeof iso2 !== 'string' || typeof name !== 'string' || typeof capital !== 'string') return [];
    const region = row.subregion ?? '';
    return [{ iso2, name, capital, region: typeof region === 'string' ? region : '' }];
}
function toState(row: Json): IState[] {
    if (!hasFields(row)) return [];
    const id = row.id ?? null;
    const name = row.name ?? null;
    const iso2 = row.iso2 ?? null;
    if (typeof id !== 'number' || typeof name !== 'string' || typeof iso2 !== 'string') return [];
    return [{ id, name, iso2 }];
}
function toCity(row: Json): ICity[] {
    if (!hasFields(row)) return [];
    const id = row.id ?? null;
    const name = row.name ?? null;
    if (typeof id !== 'number' || typeof name !== 'string') return [];
    return [{ id, name }];
}

export async function getCountries(): Promise<Place[]> {
    await loadCorpus().catch(() => console.warn('Using bundled settlement evidence'));
    return (await loadRows('countries.json')).flatMap(toPlace);
}
export async function getStatesOfCountry(code: string): Promise<IState[]> {
    return (await loadRows('states/' + encodeURIComponent(code) + '.json')).flatMap(toState);
}
export async function getCitiesOfState(code: string, region: string): Promise<ICity[]> {
    return (await loadRows('cities/' + encodeURIComponent(code + '-' + region) + '.json')).flatMap(toCity);
}
