import type { Place } from './engine.ts';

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

async function loadRows<T>(path: string): Promise<T[]> {
    const response = await fetch(new URL(path, directory), { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Location data unavailable.');
    const result: T[] = await response.json();
    if (!Array.isArray(result)) throw new Error('Invalid location data.');
    return result;
}

export function getCountries(): Promise<Place[]> {
    return loadRows<Place>('countries.json');
}
export function getStatesOfCountry(code: string): Promise<IState[]> {
    return loadRows<IState>('states/' + encodeURIComponent(code) + '.json');
}
export function getCitiesOfState(code: string, region: string): Promise<ICity[]> {
    return loadRows<ICity>('cities/' + encodeURIComponent(code + '-' + region) + '.json');
}
