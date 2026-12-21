import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { cachedContent, cachedRevision, readManifest, saveManifest, sha, type CacheEntry, type Manifest } from './corpus-cache.ts';
import { env, pipeline } from '@huggingface/transformers';
import { hasFields, readJson, type Json } from '../src/json.ts';
import type { CorpusTrait } from '../src/corpus.ts';

interface Article { text: string; source: string; year: number; revision: number }
interface Revision { title: string; revision: number }
interface Topic { id: string; words: RegExp; yes: string; no: string }

const topics: readonly Topic[] = [
    { id: 'snow', words: /\b(snow|snowfall|snowy)\b/i, yes: 'Snowfall is a regular winter occurrence in this city.', no: 'Snowfall is rare or does not occur in this city.' },
    { id: 'metro', words: /\b(metro|subway|urban rail|rapid transit)\b/i, yes: 'An operational urban rail network serves this city.', no: 'The city has no operational urban rail network.' },
    { id: 'train', words: /\b(intercity|inter-city|long.distance trains|passenger rail)\b/i, yes: 'Regular passenger rail services connect this city to other cities.', no: 'There are no passenger rail connections to other cities.' }
];

const modelRevision = '8b0ea66ab7b190bba77418ba03b67d69cfc9a1ee';
const modelHashes: Readonly<Record<string, string>> = {
    'config.json': '93b1698798a8ff921b49c40d3afa7584342b94b06fde7851d342134eadaf61c7',
    'tokenizer.json': 'd241a60d5e8f04cc1b2b3e9ef7a4921b27bf526d9f6050ab90f9267a1f9e5c66',
    'tokenizer_config.json': 'cbba05b96360d6653cf739f5cd890b10a46cc7ea77a5301abb8273ca1859f3d8',
    'onnx/model_quantized.onnx': '1dc36bc1f41b1d1da9e8f28f69f8dc6fa316410b2cde057756ddfb7083a48021'
};

async function verifyLocalModel(path: string): Promise<void> {
    for (const [file, expected] of Object.entries(modelHashes)) {
        const bytes = await readFile(join(path, 'Xenova/mobilebert-uncased-mnli', file));
        if (createHash('sha256').update(bytes).digest('hex') !== expected) throw new Error('Local MobileBERT hash mismatch: ' + file);
    }
}

async function prepareVerified(path: string): Promise<Classifier> {
    if (path) {
        await verifyLocalModel(path);
        env.localModelPath = path;
        env.allowRemoteModels = false;
    }
    return prepare();
}

const prepare = () => pipeline('zero-shot-classification', 'Xenova/mobilebert-uncased-mnli', { dtype: 'q8', device: 'cpu', revision: modelRevision });
type Classifier = Awaited<ReturnType<typeof prepare>>;

function articlePage(data: Json): Json {
    if (!hasFields(data)) return null;
    const query = data.query ?? null;
    if (!hasFields(query)) return null;
    const pages = query.pages ?? null;
    return Array.isArray(pages) ? (pages[0] ?? null) : null;
}

function toArticle(page: Json, country: string): Article | null {
    if (!hasFields(page) || 'missing' in page) return null;
    const props = page.pageprops ?? null;
    if (hasFields(props) && 'disambiguation' in props) return null;
    const text = page.extract ?? null;
    const revisions = page.revisions ?? null;
    if (typeof text !== 'string' || !Array.isArray(revisions)) return null;
    const revision = revisions[0] ?? null;
    if (!hasFields(revision)) return null;
    const id = revision.revid ?? null;
    const timestamp = revision.timestamp ?? null;
    if (typeof id !== 'number' || typeof timestamp !== 'string' || !text.slice(0, 2500).toLowerCase().includes(country.toLowerCase())) return null;
    const year = Number(timestamp.slice(0, 4));
    if (!Number.isInteger(year)) return null;
    return { text, source: 'https://en.wikipedia.org/w/index.php?oldid=' + id, year, revision: id };
}

async function wikiQuery(parameters: Record<string, string>): Promise<Json> {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', maxlag: '5', ...parameters }).toString();
    const response = await fetch(url, { headers: { 'User-Agent': 'GuessYourCountry/0.1 (https://github.com/kitty-crow/guess-your-country)' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error('Wikipedia API returned ' + response.status);
    const data = await readJson(response);
    if (hasFields(data) && 'error' in data) throw new Error('Wikipedia API rejected the query');
    return data;
}

async function article(title: string, country: string): Promise<Article | null> {
    const data = await wikiQuery({ prop: 'extracts|pageprops|revisions', rvprop: 'ids|timestamp', explaintext: '1', titles: title });
    return toArticle(articlePage(data), country);
}

function normalise(title: string): string {
    return title.replaceAll('_', ' ').trim().toLowerCase();
}

function aliases(query: { [key: string]: Json }): Map<string, string> {
    const result = new Map<string, string>();
    for (const field of ['normalized', 'redirects']) {
        const rows = query[field] ?? null;
        if (!Array.isArray(rows)) continue;
        for (const row of rows.filter(hasFields)) {
            const from = row.from ?? null;
            const to = row.to ?? null;
            if (typeof from === 'string' && typeof to === 'string') result.set(normalise(from), normalise(to));
        }
    }
    return result;
}

function revisionMap(data: Json): Map<string, Revision> {
    const result = new Map<string, Revision>();
    if (!hasFields(data)) return result;
    const query = data.query ?? null;
    if (!hasFields(query)) return result;
    const pages = query.pages ?? null;
    if (!Array.isArray(pages)) return result;
    for (const page of pages.filter(hasFields)) {
        const revisions = page.revisions ?? null;
        const title = page.title ?? null;
        if (!Array.isArray(revisions) || typeof title !== 'string') continue;
        const revision = revisions[0] ?? null;
        if (!hasFields(revision)) continue;
        const id = revision.revid ?? null;
        if (typeof id !== 'number') continue;
        result.set(normalise(title), { title, revision: id });
    }
    for (const [from, to] of aliases(query)) {
        const resolved = result.get(to) ?? null;
        if (resolved !== null) result.set(from, resolved);
    }
    return result;
}

async function revisionsFor(targets: readonly ArticleTarget[]): Promise<Map<string, Revision>> {
    const results = new Map<string, Revision>();
    for (let offset = 0; offset < targets.length; offset += 20) {
        const titles = targets.slice(offset, offset + 20).map(target => target.title).join('|');
        const data = await wikiQuery({ prop: 'revisions', rvprop: 'ids', titles });
        for (const [name, revision] of revisionMap(data)) results.set(name, revision);
    }
    return results;
}

function relevant(text: string, topic: Topic): string[] {
    return text.split(/(?<=[.!?])\s+|\n+/).map(sentence => sentence.trim())
        .filter(sentence => sentence.length >= 30 && sentence.length <= 380 && topic.words.test(sentence))
        .slice(0, 4);
}

async function score(classify: Classifier, sentence: string, topic: Topic): Promise<number> {
    const output = await classify(sentence, [topic.yes, topic.no], { hypothesis_template: '{}', multi_label: true });
    const row = Array.isArray(output) ? (output[0] ?? null) : output;
    if (row === null) return 0;
    const yes = row.scores[row.labels.indexOf(topic.yes)] ?? 0;
    const no = row.scores[row.labels.indexOf(topic.no)] ?? 0;
    return Math.max(yes, no) >= .92 && Math.abs(yes - no) >= .65 ? (yes - no) * .25 : 0;
}

async function extract(classify: Classifier, page: Article, settlementId: string, topic: Topic): Promise<CorpusTrait[]> {
    const scores: number[] = [];
    for (const sentence of relevant(page.text, topic)) scores.push(await score(classify, sentence, topic));
    const positive = Math.max(0, ...scores);
    const negative = Math.min(0, ...scores);
    const value = positive > 0 && negative < 0 ? 0 : positive + negative;
    if (Math.abs(value) < .15) return [];
    return [{ settlementId, questionId: topic.id, value: Math.round(value * 1000) / 1000, source: page.source, year: page.year }];
}

export interface ArticleTarget { id: string; title: string; country: string }

async function classifyArticle(classify: Classifier, page: Article, target: ArticleTarget): Promise<CorpusTrait[]> {
    const traits: CorpusTrait[] = [];
    for (const topic of topics) traits.push(...await extract(classify, page, target.id, topic));
    return traits;
}

function entryFor(target: ArticleTarget, page: Article, contentSha: string, extractorSha: string, traits: CorpusTrait[]): CacheEntry {
    return { title: target.title, country: target.country, revision: page.revision, contentSha, extractorSha, evidenceSha: sha(JSON.stringify(traits)), traits };
}

async function cachedArticle(target: ArticleTarget, revision: Revision, entry: CacheEntry | null, extractorSha: string, classifier: () => Promise<Classifier>): Promise<CacheEntry | null> {
    if (cachedRevision(entry, target.title, target.country, revision.revision, extractorSha)) return entry;
    const page = await article(revision.title, target.country);
    if (page === null) return { title: target.title, country: target.country, revision: revision.revision, contentSha: sha('unmatched'), extractorSha, evidenceSha: sha('[]'), traits: [] };
    const contentSha = sha(page.text);
    const traits = cachedContent(entry, target.title, target.country, contentSha, extractorSha) && entry !== null
        ? entry.traits.map(trait => ({ ...trait, source: page.source, year: page.year }))
        : await classifyArticle(await classifier(), page, target);
    return entryFor(target, page, contentSha, extractorSha, traits);
}

async function refreshTarget(manifest: Manifest, target: ArticleTarget, revisions: Map<string, Revision>, extractorSha: string, classifier: () => Promise<Classifier>): Promise<string> {
    const revision = revisions.get(normalise(target.title)) ?? null;
    const previous = manifest[target.id] ?? null;
    if (revision === null) { delete manifest[target.id]; return 'unmatched'; }
    const next = await cachedArticle(target, revision, previous, extractorSha, classifier);
    if (next === null) { delete manifest[target.id]; return 'unmatched'; }
    manifest[target.id] = next;
    if (next === previous) return 'revision unchanged';
    return previous !== null && previous.contentSha === next.contentSha && previous.extractorSha === next.extractorSha ? 'content unchanged' : 'distilled';
}

async function extractorFingerprint(): Promise<string> {
    return sha(await readFile(new URL(import.meta.url), 'utf8') + modelRevision + 'transformers-3.8.1');
}

export async function cachedWikipediaEvidence(): Promise<CorpusTrait[]> {
    const extractorSha = await extractorFingerprint();
    return Object.values(await readManifest()).flatMap(entry => entry.extractorSha === extractorSha ? entry.traits : []);
}

export async function distilWikipedia(targets: readonly ArticleTarget[]): Promise<CorpusTrait[]> {
    env.cacheDir = '.cache/wikipedia-model';
    const modelPath = process.env.WIKIPEDIA_MODEL_PATH ?? '';
    const extractorSha = await extractorFingerprint();
    const manifest = await readManifest();
    const revisions = await revisionsFor(targets);
    let pending: Promise<Classifier> | null = null;
    const classifier = () => { pending ??= prepareVerified(modelPath); return pending; };
    let completed = 0;
    try {
        for (const target of targets) {
            const status = await refreshTarget(manifest, target, revisions, extractorSha, classifier);
            console.log('Wikipedia ' + (++completed) + '/' + targets.length + ': ' + target.title + ' (' + status + ')');
            if (completed % 20 === 0) await saveManifest(manifest);
        }
    } finally {
        await saveManifest(manifest);
    }
    // Preserve earlier batches, including ranks outside the current refresh.
    return Object.values(manifest).flatMap(entry => entry.extractorSha === extractorSha ? entry.traits : []);
}
