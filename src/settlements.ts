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

// Difference in daylight duration between the solstices, using the
// population-weighted latitude and mean axial tilt, independent of longitude.
function seasonalDaylight(latitude: number): number {
    const radians = Math.PI / 180;
    const hourAngle = Math.acos(Math.max(-1, -Math.tan(Math.abs(latitude) * radians) * Math.tan(23.44 * radians)));
    return 48 * hourAngle / Math.PI - 24;
}

// These are deliberately weak proxies, not measured answers to the questions.
function urbanTraits(row: typeof settlements[number]): Readonly<Record<string, number>> {
    return {
        urbanextent: tendency(row.areaKm2, 100, 500),
        urbandensity: tendency(row.density, 2500, 8000),
        daylight: tendency(seasonalDaylight(row.latitude), 2, 5.5)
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

function profilesByCountry(): Map<string, SettlementProfile[]> {
    const index = new Map<string, SettlementProfile[]>();
    for (const row of settlements) {
        const group = index.get(row.country) ?? [];
        group.push(officialProfile(row));
        index.set(row.country, group);
    }
    return index;
}

const official = profilesByCountry();

function legacyProfiles(country: string, candidates: readonly SettlementProfile[]): SettlementProfile[] {
    return (citySeeds[country] ?? [])
        .filter(seed => !candidates.some(city => cityNameKey(city.name) === cityNameKey(seed.name)))
        .map(city => ({ ...city, id: 'seed:' + country + ':' + cityNameKey(city.name), country, population: 0 }));
}

export function settlementProfiles(country: string): SettlementProfile[] {
    const candidates = official.get(country) ?? [];
    return [...candidates.map(city => ({ ...city, traits: { ...city.traits, ...corpusTraits(city.id) } })), ...legacyProfiles(country, candidates)];
}

export function settlementTendency(country: string, questionId: string): number {
    const cities = official.get(country) ?? [];
    // Do not infer that all residents of a country live in its large cities.
    const weight = cities.reduce((sum, city) => sum + city.population, 0);
    const evidence = cities.reduce((sum, city) => sum + city.population * (city.traits[questionId] ?? 0), 0);
    return weight ? evidence / weight * .5 : 0;
}
