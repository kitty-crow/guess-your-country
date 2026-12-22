import { expect, test } from 'bun:test';
import { interpretEvidence } from '../src/evidence.ts';
import { eligibleWording, fallbackWording, wordingPrompt } from '../src/questionWording.ts';
import { questions } from '../src/questions.ts';

test('all answer types use model evidence rather than fixed choice weights', () => {
    expect(interpretEvidence(.85, .15, 'yes').value).toBeCloseTo(.85);
    expect(interpretEvidence(.15, .85, 'no').value).toBeCloseTo(.15);
    expect(interpretEvidence(.85, .15, 'no').value).toBeCloseTo(.3);
    expect(interpretEvidence(.15, .15, 'yes').value).toBeCloseTo(.7);
    expect(interpretEvidence(.85, .15, 'skip').value).toBe(.5);
    expect(interpretEvidence(.56, .44, 'written').value).toBeCloseTo(.56);
});

test('question wording rejects direct origin cues or multiple questions', () => {
    expect(eligibleWording('Did people normally drink tap water?', ['Japan'])).toBe(true);
    expect(eligibleWording('Did people in Japan drink tap water?', ['Japan'])).toBe(false);
    expect(eligibleWording('What country were you born in?', [])).toBe(false);
    expect(eligibleWording('Did people drink tap water? Was it cold?', [])).toBe(false);
});

test('question wording rejects preambles, lists, wrappers and answer hints', () => {
    const invalid = [
        'A few questions: Did people drink tap water?',
        'HERE IS A QUESTION: Did people drink tap water?',
        'Question 1. Did people drink tap water?',
        '1) Did people drink tap water?',
        '- Did people drink tap water?',
        '“Did people drink tap water?”',
        'Did people drink tap water (yes/no)?',
        'Did people drink tap water?\nWas it cold?',
        'Did people drink tap water! Was it cold?'
    ];
    for (const candidate of invalid) expect(eligibleWording(candidate, [])).toBe(false);
    expect(eligibleWording('Thinking back, did people drink tap water?', [])).toBe(true);
    expect(eligibleWording('When you were growing up, was tap water usually safe?', [])).toBe(true);
    expect(eligibleWording('How often did you drink tap water?', [])).toBe(true);
});

test('fallback varies wording without altering the selected trait', () => {
    const q = questions[0] ?? null;
    if (q === null) throw new Error('Missing question');
    expect(fallbackWording(q, 0) === fallbackWording(q, .9)).toBe(false);
    expect(wordingPrompt(q)).toContain(q.prompt);
});
