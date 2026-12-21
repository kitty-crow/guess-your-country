import { guessCity, rankCountries, rankScore, type Answer, type Place } from './engine.ts';
import { cityNameKey } from './settlements.ts';

export interface EvaluationCase {
    country: string;
    city: string;
    answers: readonly Answer[];
    weight: number;
}

function outcome(places: readonly Place[], record: EvaluationCase) {
    const ranks = rankCountries(places, record.answers);
    const best = ranks[0] ?? null;
    const evidence = record.answers.filter(answer => Math.abs(answer.value - .5) >= .1).length;
    const abstained = best === null || evidence < 3 || rankScore(ranks, 1) >= best.score * .95;
    const countryCorrect = !abstained && best !== null && best.place.iso2 === record.country;
    const city = countryCorrect && best !== null ? guessCity(best.place, record.answers) : '';
    return {
        countryCorrect,
        countryTopThree: ranks.slice(0, 3).some(rank => rank.place.iso2 === record.country),
        jointCorrect: countryCorrect && city !== 'Not enough evidence' && cityNameKey(city) === cityNameKey(record.city),
        abstained
    };
}

function lowerBound(rate: number, effectiveN: number): number {
    if (!effectiveN) return 0;
    const z = 1.96;
    const factor = z * z / effectiveN;
    return (rate + factor / 2 - z * Math.sqrt((rate * (1 - rate) + factor / 4) / effectiveN)) / (1 + factor);
}

export function evaluate(places: readonly Place[], records: readonly EvaluationCase[]) {
    const sum = records.reduce((total, record) => total + record.weight, 0);
    if (!sum) throw new Error('No labelled evaluation sessions.');
    const squared = records.reduce((total, record) => total + record.weight ** 2, 0);
    const effectiveN = sum ** 2 / squared;
    const outcomes = records.map(record => ({ ...outcome(places, record), weight: record.weight }));
    const share = (key: keyof ReturnType<typeof outcome>): number =>
        outcomes.reduce((total, row) => total + (row[key] ? row.weight : 0), 0) / sum;
    const joint = share('jointCorrect');
    return {
        sessions: records.length,
        effectiveN,
        countryTopOne: share('countryCorrect'),
        countryTopThree: share('countryTopThree'),
        countryAndCityTopOne: joint,
        countryAndCityLower95: lowerBound(joint, effectiveN),
        countryAbstention: share('abstained')
    };
}
