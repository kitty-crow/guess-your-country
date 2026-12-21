import type { Place } from './engine.ts';
import { settlementProfiles } from './settlements.ts';
import type { Question } from './questions.ts';

// The generator sees only the selected trait, not candidate origins or user text.
export function wordingPrompt(question: Question): string {
    return 'Rewrite this question in natural conversational English. Keep the same meaning and ask just one question: ' + question.prompt;
}

export function eligibleWording(value: string, forbidden: readonly string[]): boolean {
    if (value.length < 12 || value.length > 180 || !value.endsWith('?') || value.split('?').length !== 2) return false;
    if (/\b(nationality|native language|mother tongue|what country|which country|what city|which city|where are you from|born in|flag|anthem|currency name)\b/i.test(value)) return false;
    const words = ' ' + value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
    return !forbidden.some(name => {
        const token = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        return token.length > 2 && words.includes(' ' + token + ' ');
    });
}

// A safe, variable fallback preserves the original test if generation fails.
export function fallbackWording(question: Question, random = Math.random()): string {
    const prefixes = ['Thinking back, ', 'In your experience, ', 'Where you grew up, '];
    const prefix = prefixes[Math.floor(random * prefixes.length)] ?? 'Thinking back, ';
    return prefix + question.prompt.charAt(0).toLowerCase() + question.prompt.slice(1);
}

export function forbiddenOrigins(places: readonly Place[]): string[] {
    return places.flatMap(place => [place.name, place.capital, ...settlementProfiles(place.iso2).map(city => city.name)]);
}
