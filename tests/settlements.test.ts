import { expect, test } from 'bun:test';
import { settlementCoverage, settlements, settlementProfiles } from '../src/settlements.ts';
import { rankCities } from '../src/engine.ts';
import { evaluate } from '../src/evaluation.ts';

test('UN settlement catalogue has 500 unique entries in population order', () => {
    expect(settlements.length).toBe(500);
    expect(new Set(settlements.map(city => city.id)).size).toBe(500);
    expect(settlements.every((city, index) => city.population <= (settlements[index - 1] ?? city).population)).toBe(true);
    expect(settlementCoverage.map(phase => phase.count)).toEqual([100, 300, 500]);
    expect((settlementCoverage[2] ?? { population: 0 }).population).toBe(settlements.reduce((sum, city) => sum + city.population, 0));
});

test('all 500 settlements participate in ranking and aliases are not duplicate candidates', () => {
    const countries = [...new Set(settlements.map(city => city.country))];
    const profiles = countries.flatMap(country => settlementProfiles(country));
    expect(profiles.filter(city => city.id.startsWith('un:')).length).toBe(500);
    expect(settlementProfiles('JP').filter(city => city.name === 'Tokyo').length).toBe(1);
    expect(settlementProfiles('MX').some(city => city.name === 'Texcoco')).toBe(true);
    const ranks = rankCities({ iso2: 'ID', name: 'Indonesia', capital: 'Jakarta', region: '' }, [{ questionId: 'urbanextent', value: 1 }]);
    expect(ranks.some(rank => rank.city.name === 'Jakarta' && rank.score > 0)).toBe(true);
});

test('evaluation counts abstention as incorrect, not a successful guess', () => {
    const places = [{ iso2: 'JP', name: 'Japan', capital: 'Tokyo', region: '' }];
    const report = evaluate(places, [{ country: 'JP', city: 'Tokyo', answers: [], weight: 1 }]);
    expect(report.countryAndCityTopOne).toBe(0);
    expect(report.countryAbstention).toBe(1);
});
