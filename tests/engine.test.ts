import { expect, test } from 'bun:test';
import { rankCountries, nextQuestion, canGuess, guessCity, type Answer } from '../src/engine.ts';
import { questions, limit } from '../src/questions.ts';

const places = [
    { iso2: 'JP', name: 'Japan', capital: 'Tokyo' },
    { iso2: 'VE', name: 'Venezuela', capital: 'Caracas' },
    { iso2: 'XX', name: 'Unprofiled', capital: '' }
];

test('all countries begin equally likely', () => {
    const ranks = rankCountries(places, []);
    expect(ranks.map(row => row.score)).toEqual([1/3, 1/3, 1/3]);
});

test('skips do not alter scores', () => {
    expect(rankCountries(places, [{ questionId: 'power', value: .5 }])).toEqual(rankCountries(places, []));
});

test('next question is unique and bounded', () => {
    const answers: Answer[] = [];
    for (let i = 0; i < limit; i += 1) {
        const question = nextQuestion(rankCountries(places, answers), answers);
        if (!question) throw new Error('Question pool exhausted');
        expect(answers.some(answer => answer.questionId === question.id)).toBe(false);
        answers.push({ questionId: question.id, value: .5 });
    }
    expect(nextQuestion(rankCountries(places, answers), answers)).toBeNull();
    expect(canGuess(rankCountries(places, answers), answers)).toBe(false);
});

test('all question IDs are distinct', () => {
    expect(new Set(questions.map(question => question.id)).size).toBe(questions.length);
});

test('city guesses are conditional on country evidence', () => {
    const japan = { iso2: 'JP', name: 'Japan', capital: 'Tokyo' };
    expect(guessCity(japan, [{ questionId: 'snow', value: 1 }, { questionId: 'heat', value: 1 }])).toBe('Sapporo');
});

test('no evidence cannot turn a capital or population rank into a city guess', () => {
    expect(guessCity({ iso2: 'GB', name: 'United Kingdom', capital: 'London' }, [])).toBe('Not enough evidence');
});
