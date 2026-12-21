import { setTimeout as delay } from 'node:timers/promises';
import { hasFields, readJson, type Json } from '../src/json.ts';

const agent = 'GuessYourCountry/0.1 (https://github.com/kitty-crow/guess-your-country)';
const attempts = 4;
let nextRequestAt = 0;

export function retryDelay(header: string | null, attempt: number): number {
    const fallback = 60_000 * 2 ** attempt;
    if (header === null) return fallback;
    const seconds = Number(header);
    const milliseconds = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
    return Number.isFinite(milliseconds) ? Math.max(fallback, milliseconds) : fallback;
}

async function request(url: URL): Promise<Response> {
    await delay(Math.max(0, nextRequestAt - Date.now()));
    nextRequestAt = Date.now() + 1000;
    return fetch(url, { headers: { 'User-Agent': agent }, signal: AbortSignal.timeout(20000) });
}

function maxlag(data: Json): boolean {
    if (!hasFields(data)) return false;
    const error = data.error ?? null;
    return hasFields(error) && (error.code ?? null) === 'maxlag';
}

async function waitToRetry(response: Response, attempt: number): Promise<void> {
    const milliseconds = retryDelay(response.headers.get('Retry-After'), attempt);
    console.log('Wikipedia API requested a pause: retrying in ' + Math.ceil(milliseconds / 1000) + ' seconds');
    await delay(milliseconds);
}

export async function wikiQuery(parameters: Record<string, string>): Promise<Json> {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', maxlag: '5', ...parameters }).toString();
    for (let attempt = 0; attempt < attempts; attempt += 1) {
        const response = await request(url);
        if ((response.status === 429 || response.status === 503) && attempt < attempts - 1) {
            await waitToRetry(response, attempt);
            continue;
        }
        if (!response.ok) throw new Error('Wikipedia API returned ' + response.status);
        const data = await readJson(response);
        if (maxlag(data) && attempt < attempts - 1) { await waitToRetry(response, attempt); continue; }
        if (hasFields(data) && 'error' in data) throw new Error('Wikipedia API rejected the query');
        return data;
    }
    throw new Error('Wikipedia API retry limit reached');
}
