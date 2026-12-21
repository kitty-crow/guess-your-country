import { readFile } from 'node:fs/promises';
import { evaluate, type EvaluationCase } from '../src/evaluation.ts';
import { questions, limit } from '../src/questions.ts';
import { hasFields, type Json } from '../src/json.ts';
import { settlementCoverage } from '../src/settlements.ts';
import type { Answer, Place } from '../src/engine.ts';

const parse: (input: string) => Json = JSON.parse;

function parseAnswer(value: Json): Answer {
    if (!hasFields(value)) throw new Error('Invalid answer');
    const { questionId, value: choice } = value;
    if (typeof questionId !== 'string' || !questions.some(q => q.id === questionId) || typeof choice !== 'number' || ![0, .5, 1].includes(choice)) throw new Error('Invalid answer value');
    return { questionId, value: choice };
}

function parseRecord(value: Json): EvaluationCase {
    if (!hasFields(value)) throw new Error('Invalid session');
    const { country, city, answers, weight } = value;
    if (typeof country !== 'string' || !/^[A-Z]{2}$/.test(country) || typeof city !== 'string' || !city.trim() || !Array.isArray(answers) || typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) throw new Error('Invalid labelled session');
    const parsed = answers.map(parseAnswer);
    if (parsed.length > limit || new Set(parsed.map(answer => answer.questionId)).size !== parsed.length) throw new Error('Invalid question sequence');
    return { country, city, weight, answers: parsed };
}

function parsePlace(value: Json): Place {
    if (!hasFields(value)) throw new Error('Invalid country');
    const { iso2, name, capital } = value;
    if (typeof iso2 !== 'string' || typeof name !== 'string' || typeof capital !== 'string') throw new Error('Invalid country fields');
    return { iso2, name, capital };
}

const path = process.argv[2];
if (!path) throw new Error('Usage: bun scripts/evaluate.ts <held-out-labels.json>');
const raw = parse(await readFile(path, 'utf8'));
const countries = parse(await readFile(new URL('../vendor/countrystatecity/src/countries-browser/data/countries.json', import.meta.url), 'utf8'));
if (!Array.isArray(raw) || !Array.isArray(countries)) throw new Error('Expected JSON arrays');
const places = countries.map(parsePlace);
const cases = raw.map(parseRecord);
if (cases.some(record => !places.some(place => place.iso2 === record.country))) throw new Error('Unknown country label');
const result = evaluate(places, cases);
const coverage = settlementCoverage.at(-1)?.worldShare ?? 0;
const ready = coverage >= .30 && result.effectiveN >= 300 && result.countryAndCityLower95 >= .30;
console.log(JSON.stringify({ ...result, catalogueWorldShare: coverage, releaseReady: ready }, null, 2));
if (process.argv.includes('--release') && !ready) process.exitCode = 1;
