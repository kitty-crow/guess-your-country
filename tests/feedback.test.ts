import { expect, test } from 'bun:test';
import { makeFeedback, trainingAnswer } from '../src/feedback.ts';
import { rankCountries } from '../src/engine.ts';
import { questions } from '../src/questions.ts';

test('training feedback preserves only individually permitted written text and includes a scored correction', () => {
    const q = questions[0] ?? null;
    if (q === null) throw new Error('Missing question');
    const evidence = { yes: .9, no: .1, value: .9 };
    const written = trainingAnswer(q, evidence, 'written', 'It happened often.');
    const withheld = trainingAnswer(q, evidence, 'written', '');
    const choice = trainingAnswer(q, evidence, 'yes', 'must not be included');
    expect(written.text).toBe('It happened often.');
    expect(withheld.text).toBe('');
    expect(choice.text).toBe('');
    const place = { iso2: 'VE', name: 'Venezuela', capital: 'Caracas', region: '' };
    const feedback = makeFeedback('VE', 'Caracas', [written], rankCountries([place], [written]));
    expect(feedback.consent).toBe(true);
    expect(feedback.answers).toEqual([written]);
    expect(feedback.predictedCountry).toBe('VE');
    expect(feedback.cityGuesses.length).toBeGreaterThan(0);
    expect(feedback.city).toBe('Caracas');
});
