import { expect, test } from 'bun:test';
import { questions } from '../src/questions.ts';
import { nliProbabilities, writtenHypotheses, writtenPremise, writtenSupport } from '../src/writtenEvidence.ts';

const snow = questions.find(q => q.id === 'snow') ?? null;

test('written statements remain intact instead of being prefixed with a competing question', () => {
    if (snow === null) throw new Error('Snow question missing');
    expect(writtenPremise(snow, 'I doesn’t snow where I grew up')).toBe("I doesn't snow where I grew up");
    expect(writtenPremise(snow, 'Only once or twice')).toContain(snow.prompt);
    expect(writtenHypotheses(snow)[0]).toContain('settled');
});

test('all three NLI logits contribute to evidence, including neutral', () => {
    const probabilities = nliProbabilities(new Float32Array([0, 8, 0]));
    expect(probabilities.entailment).toBeLessThan(.001);
    expect(probabilities.contradiction).toBeLessThan(.001);
    expect(writtenSupport(probabilities, probabilities, true).value).toBe(.5);
});

test('contradiction of regular snow supports its absence without forcing a button choice', () => {
    const evidence = writtenSupport({ entailment: .002, contradiction: .929 }, { entailment: .014, contradiction: .002 }, true);
    expect(evidence.value).toBeCloseTo(.0365);
    expect(writtenSupport({ entailment: .9, contradiction: .02 }, { entailment: .4, contradiction: .05 }, true).value).toBeCloseTo(.75);
    expect(writtenSupport({ entailment: .002, contradiction: .929 }, { entailment: .014, contradiction: .002 }, false).value).toBe(.5);
});
