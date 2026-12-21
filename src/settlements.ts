import { corpusTraits } from './corpus.ts';
import dataset from './data/settlements-2025.json';
import { citySeeds, type CitySeed } from './profiles.ts';

export interface SettlementProfile extends CitySeed {
    id: string;
    country: string;
    population: number;
}

export const settlementCoverage = dataset.phases;
export const settlements = dataset.settlements;

function tendency(value: number, low: number, high: number): number {
    if (value <= low) return -.35;
    if (value >= high) return .35;
    return 0;
}

// These are deliberately weak proxies, not measured answers to the questions.
function urbanTraits(row: typeof settlements[number]): Readonly<Record<string, number>> {
    return {
        urbanextent: tendency(row.areaKm2, 100, 500),
        urbandensity: tendency(row.density, 2500, 8000)
    };
}

export function cityNameKey(name: string): string {
    const parts = name.match(/\(([^)]+)\)$/) ?? [];
    const alias = parts[1] ?? name;
    return alias.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function officialProfile(row: typeof settlements[number]): SettlementProfile {
    const seeds = citySeeds[row.country] ?? [];
    const seed = seeds.find(city => cityNameKey(city.name) === cityNameKey(row.name)) ?? null;
    return {
        id: 'un:' + row.id,
        name: seed === null ? row.name : seed.name,
        country: row.country,
        population: row.population,
        traits: { ...urbanTraits(row), ...(seed === null ? {} : seed.traits) }
    };
}

const official = settlements.map(officialProfile);

function legacyProfiles(country: string, candidates: readonly SettlementProfile[]): SettlementProfile[] {
    return (citySeeds[country] ?? [])
        .filter(seed => !candidates.some(city => cityNameKey(city.name) === cityNameKey(seed.name)))
        .map(city => ({ ...city, id: 'seed:' + country + ':' + cityNameKey(city.name), country, population: 0 }));
}

export function settlementProfiles(country: string): SettlementProfile[] {
    const candidates = official.filter(city => city.country === country);
    return [...candidates.map(city => ({ ...city, traits: { ...city.traits, ...corpusTraits(city.id) } })), ...legacyProfiles(country, candidates)];
}

export function settlementTendency(country: string, questionId: string): number {
    const cities = official.filter(city => city.country === country);
    // Do not infer that all residents of a country live in its large cities.
    const weight = cities.reduce((sum, city) => sum + city.population, 0);
    const evidence = cities.reduce((sum, city) => sum + city.population * (city.traits[questionId] ?? 0), 0);
    return weight ? evidence / weight * .5 : 0;
}
