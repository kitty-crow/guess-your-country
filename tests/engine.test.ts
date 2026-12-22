import { expect, test } from 'bun:test';
import { rankCountries, rankHypotheses, splitHypotheses, nextQuestion, canGuess, guessCity, cityPrediction, rankCities, traceEvidence, type Answer } from '../src/engine.ts';
import { questions, limit } from '../src/questions.ts';

const places = [
    { iso2: 'JP', name: 'Japan', capital: 'Tokyo', region: '' },
    { iso2: 'VE', name: 'Venezuela', capital: 'Caracas', region: '' },
    { iso2: 'XX', name: 'Unprofiled', capital: '', region: '' }
];

test('all countries begin equally likely', () => {
    const ranks = rankCountries(places, []);
    for (const rank of ranks) expect(rank.score).toBeCloseTo(1/3);
});

test('skips do not alter scores', () => {
    expect(rankCountries(places, [{ questionId: 'power', value: .5 }])).toEqual(rankCountries(places, []));
});

test('next question is unique and bounded', () => {
    const answers: Answer[] = [];
    for (let i = 0; i < limit; i += 1) {
        const question = nextQuestion(rankCountries(places, answers), answers);
        if (!question) break;
        expect(answers.some(answer => answer.questionId === question.id)).toBe(false);
        answers.push({ questionId: question.id, value: .5 });
    }
    expect(answers.length).toBeGreaterThan(0);
    expect(nextQuestion(rankCountries(places, answers), answers)).toBeNull();
    expect(canGuess(rankCountries(places, answers), answers)).toBe(false);
});

test('all question IDs are distinct', () => {
    expect(new Set(questions.map(question => question.id)).size).toBe(questions.length);
});

test('city guesses are conditional on country evidence', () => {
    const japan = { iso2: 'JP', name: 'Japan', capital: 'Tokyo', region: '' };
    const answers = [{ questionId: 'snow', value: 1 }, { questionId: 'heat', value: 1 }];
    const best = rankCities(japan, answers)[0] ?? null;
    expect(best === null ? '' : best.city.name).toBe('Sapporo');
    expect(guessCity(japan, answers)).toBe('Not enough evidence');
});

test('no evidence cannot turn a capital or population rank into a city guess', () => {
    expect(guessCity({ iso2: 'GB', name: 'United Kingdom', capital: 'London', region: '' }, [])).toBe('Not enough evidence');
});


test('binary branches conserve mass and select informative checks', () => {
    const rows = rankHypotheses(places, []);
    const q = questions.find(item => item.id === 'water') ?? null;
    if (q === null) throw new Error('Missing water question');
    const split = splitHypotheses(rows, q);
    expect(split.yesMass + split.noMass).toBeCloseTo(1);
    expect(split.gain).toBeGreaterThan(0);
    expect(split.yes.reduce((sum, row) => sum + row.score, 0)).toBeCloseTo(1);
    expect(split.no.reduce((sum, row) => sum + row.score, 0)).toBeCloseTo(1);
});

test('evidence trace reflects the actual update and skips are neutral', () => {
    const water = { questionId: 'water', value: 0 };
    const before = rankCountries(places, []);
    const after = rankCountries(places, [water]);
    const prior = before.find(row => row.place.iso2 === 'VE') ?? null;
    const posterior = after.find(row => row.place.iso2 === 'VE') ?? null;
    if (prior === null || posterior === null) throw new Error('Missing Venezuela');
    expect(posterior.score).toBeGreaterThan(prior.score);
    expect(traceEvidence(places, [], water).supported).toContain('Venezuela');
    expect(traceEvidence(places, [], { ...water, value: .5 }).supported).toEqual([]);
});

test('weak city evidence still produces named candidates without claiming confidence', () => {
    const japan = { iso2: 'JP', name: 'Japan', capital: 'Tokyo', region: '' };
    const answers = [{ questionId: 'snow', value: 1 }, { questionId: 'heat', value: 1 }];
    const result = cityPrediction(japan, answers);
    const best = result.candidates[0] ?? null;
    expect(best === null ? '' : best.city.name).toBe('Sapporo');
    expect(result.status === 'confident').toBe(false);
    expect(result.candidates.length).toBe(3);
    expect(result.unprofiledScore + rankCities(japan, answers).reduce((sum, row) => sum + row.score, 0)).toBeCloseTo(1);
});

test('tied cities are shown as tentative and not judged confident', () => {
    const place = { iso2: 'VE', name: 'Venezuela', capital: 'Caracas', region: '' };
    const result = cityPrediction(place, []);
    expect(result.status).toBe('tied');
    const best = result.candidates[0] ?? null;
    const next = result.candidates[1] ?? null;
    if (best === null || next === null) throw new Error('Missing city candidates');
    expect(best.city.population).toBeGreaterThanOrEqual(next.city.population);
    expect(guessCity(place, [])).toBe('Not enough evidence');
});

test('unprofiled countries are distinguished from low-confidence cities', () => {
    const result = cityPrediction({ iso2: 'XX', name: 'Unknown', capital: '', region: '' }, []);
    expect(result.status).toBe('unprofiled');
    expect(result.candidates).toEqual([]);
    expect(result.unprofiledScore).toBe(1);
});

test('a clear country lead shifts questions towards settlement distinctions', () => {
    const candidates = [...places.slice(0, 2), { iso2: 'GB', name: 'United Kingdom', capital: 'London', region: '' }];
    const answers = [{ questionId: 'water', value: 0 }, { questionId: 'power', value: 1 }, { questionId: 'fuel', value: 0 }, { questionId: 'savings', value: 1 }];
    const ranks = rankCountries(candidates, answers);
    const best = ranks[0] ?? null;
    if (best === null) throw new Error('Missing leading country');
    expect(best.place.iso2).toBe('VE');
    expect(best.score).toBeGreaterThan(.8);
    const next = nextQuestion(ranks, answers);
    expect(next === null ? '' : next.id).toBe('ac');
});

test('additional traits influence rankings without repeating questions', () => {
    const answer = { questionId: 'power', value: .5, related: [{ questionId: 'water', value: 0 }, { questionId: 'snow', value: 0 }] };
    expect(rankCountries(places, [answer])).toEqual(rankCountries(places, answer.related));
    expect(rankCountries(places, [answer, { questionId: 'water', value: 0 }])).toEqual(rankCountries(places, answer.related));
    const next = nextQuestion(rankCountries(places, [answer]), [answer]);
    expect(next === null || !['power', 'water', 'snow'].includes(next.id)).toBe(true);
    expect(traceEvidence(places, [], answer).supported.length).toBeGreaterThan(0);
});
test('uninformative splits are not asked', () => {
    const unknown = [{ iso2: 'XX', name: 'Unknown', capital: '', region: '' }, { iso2: 'XY', name: 'Unknown 2', capital: '', region: '' }];
    expect(nextQuestion(rankCountries(unknown, []), [])).toBeNull();
});
