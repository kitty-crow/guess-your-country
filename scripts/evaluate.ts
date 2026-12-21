import { readFile } from 'node:fs/promises';
import { baseCorpusEvidence, setCorpusEvidence } from '../src/corpus.ts';
import { cachedWikipediaEvidence } from './wikipedia-nlp.ts';
import { evaluate, type EvaluationCase } from '../src/evaluation.ts';
import { questions, limit } from '../src/questions.ts';
import { hasFields, type Json } from '../src/json.ts';
import { settlementCoverage } from '../src/settlements.ts';
import type { Answer, Place } from '../src/engine.ts';

const parse: (input: string) => Json = JSON.parse;

function parseAnswer(value: Json): Answer {
    if (!hasFields(value)) throw new Error('Invalid answer');
    const questionId = value.questionId ?? null;
    const choice = value.value ?? null;
    if (typeof questionId !== 'string' || !questions.some(q => q.id === questionId) || typeof choice !== 'number' || (!Number.isFinite(choice) || choice < 0 || choice > 1)) throw new Error('Invalid answer value');
    return { questionId, value: choice };
}

function parseRecord(value: Json): EvaluationCase {
    if (!hasFields(value)) throw new Error('Invalid session');
    const country = value.country ?? null;
    const city = value.city ?? null;
    const answers = value.answers ?? null;
    const weight = value.weight ?? null;
    if (typeof country !== 'string' || !/^[A-Z]{2}$/.test(country) || typeof city !== 'string' || !city.trim() || !Array.isArray(answers) || typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) throw new Error('Invalid labelled session');
    const parsed = answers.map(parseAnswer);
    if (parsed.length > limit || new Set(parsed.map(answer => answer.questionId)).size !== parsed.length) throw new Error('Invalid question sequence');
    return { country, city, weight, answers: parsed };
}

function parsePlace(value: Json): Place {
    if (!hasFields(value)) throw new Error('Invalid country');
    const iso2 = value.iso2 ?? null;
    const name = value.name ?? null;
    const capital = value.capital ?? '';
    if (typeof iso2 !== 'string' || typeof name !== 'string' || typeof capital !== 'string') throw new Error('Invalid country fields');
    const region = value.subregion ?? '';
    return { iso2, name, capital, region: typeof region === 'string' ? region : '' };
}

const path = process.argv[2] ?? null;
if (!path) throw new Error('Usage: bun scripts/evaluate.ts <held-out-labels.json>');
const raw = parse(await readFile(path, 'utf8'));
const countries = parse(await readFile(new URL('../vendor/countrystatecity/src/countries-browser/data/countries.json', import.meta.url), 'utf8'));
if (!Array.isArray(raw) || !Array.isArray(countries)) throw new Error('Expected JSON arrays');
const places = countries.map(parsePlace);
const cases = raw.map(parseRecord);
if (cases.some(record => !places.some(place => place.iso2 === record.country))) throw new Error('Unknown country label');
const corpus = [...baseCorpusEvidence(), ...await cachedWikipediaEvidence()];
setCorpusEvidence(corpus);
const result = evaluate(places, cases);
const phase = settlementCoverage.at(-1) ?? null;
const coverage = phase === null ? 0 : phase.worldShare;
const ready = coverage >= .30 && result.effectiveN >= 300 && result.countryAndCityLower95 >= .30;
console.log(JSON.stringify({ ...result, catalogueWorldShare: coverage, corpusTraits: corpus.length, releaseReady: ready }, null, 2));
if (process.argv.includes('--release') && !ready) process.exitCode = 1;
