import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { CorpusTrait } from '../src/corpus.ts';
import { hasFields, type Json } from '../src/json.ts';

export interface CacheEntry {
    title: string;
    country: string;
    revision: number;
    contentSha: string;
    extractorSha: string;
    evidenceSha: string;
    traits: CorpusTrait[];
}
export type Manifest = Record<string, CacheEntry>;
const manifestPath = '.cache/wikipedia-corpus/manifest.json';
const seedPath = 'src/data/wikipedia-cache.json';
const parse: (text: string) => Json = JSON.parse;

export function sha(value: string): string {
    return createHash('sha256').update(value).digest('hex');
}

async function ensureDirectory(path: string): Promise<void> {
    if (existsSync(path)) return;
    const parent = dirname(path);
    if (parent !== path) await ensureDirectory(parent);
    await mkdir(path);
}

export async function writeChanged(path: string, content: string): Promise<boolean> {
    const previous = await readFile(path, 'utf8').catch(() => null);
    if (previous !== null && sha(previous) === sha(content)) return false;
    await ensureDirectory(dirname(path));
    const temporary = path + '.tmp';
    await writeFile(temporary, content);
    await rename(temporary, path);
    return true;
}

function decodeTrait(value: Json, id: string): CorpusTrait | null {
    if (!hasFields(value)) return null;
    const settlementId = value.settlementId ?? null;
    const questionId = value.questionId ?? null;
    const weight = value.value ?? null;
    const source = value.source ?? null;
    const year = value.year ?? null;
    if (settlementId !== id || typeof questionId !== 'string' || typeof weight !== 'number' || !Number.isFinite(weight) || Math.abs(weight) > .25 || typeof source !== 'string' || !source.startsWith('https://en.wikipedia.org/w/index.php?oldid=') || typeof year !== 'number' || !Number.isInteger(year)) return null;
    return { settlementId, questionId, value: weight, source, year };
}

function decodeEntry(value: Json, id: string): CacheEntry | null {
    if (!hasFields(value)) return null;
    const title = value.title ?? null;
    const country = value.country ?? null;
    const revision = value.revision ?? null;
    const contentSha = value.contentSha ?? null;
    const extractorSha = value.extractorSha ?? null;
    const evidenceSha = value.evidenceSha ?? null;
    const traits = value.traits ?? null;
    if (typeof title !== 'string' || typeof country !== 'string' || typeof revision !== 'number' || !Number.isInteger(revision) || typeof contentSha !== 'string' || typeof extractorSha !== 'string' || typeof evidenceSha !== 'string' || !Array.isArray(traits) || sha(JSON.stringify(traits)) !== evidenceSha) return null;
    const decoded = traits.flatMap(row => {
        const trait = decodeTrait(row, id);
        return trait === null ? [] : [trait];
    });
    if (decoded.length !== traits.length) return null;
    return { title, country, revision, contentSha, extractorSha, evidenceSha, traits: decoded };
}

async function readEntries(path: string): Promise<Manifest> {
    const body = await readFile(path, 'utf8').catch(() => '');
    if (!body) return {};
    const data = parse(body);
    if (!hasFields(data) || (data.schema ?? null) !== 1) throw new Error('Unsupported corpus cache manifest');
    const entries = data.entries ?? null;
    if (!hasFields(entries)) throw new Error('Invalid corpus cache');
    return Object.fromEntries(Object.entries(entries).flatMap(([id, row]) => {
        const entry = decodeEntry(row, id);
        return entry === null ? [] : [[id, entry]];
    }));
}

export function mergeManifests(seed: Manifest, local: Manifest, extractorSha = ''): Manifest {
    const entries = { ...seed };
    for (const [id, entry] of Object.entries(local)) {
        const prior = entries[id] ?? null;
        const localMatches = entry.extractorSha === extractorSha;
        const seedMatches = prior !== null && prior.extractorSha === extractorSha;
        if (prior === null || (localMatches && !seedMatches) || (localMatches === seedMatches && entry.revision >= prior.revision)) entries[id] = entry;
    }
    return entries;
}

export async function readManifest(extractorSha = ''): Promise<Manifest> {
    return mergeManifests(await readEntries(seedPath), await readEntries(manifestPath), extractorSha);
}

export async function saveManifest(manifest: Manifest): Promise<boolean> {
    const entries = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
    return writeChanged(manifestPath, JSON.stringify({ schema: 1, entries }, null, 2) + '\n');
}

export async function saveSnapshot(): Promise<boolean> {
    const entries = await readManifest();
    const lines = Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)).map(([id, entry]) => JSON.stringify(id) + ':' + JSON.stringify(entry));
    return writeChanged(seedPath, '{"schema":1,"entries":{\n' + lines.join(',\n') + '\n}}\n');
}

export function cachedRevision(entry: CacheEntry | null, title: string, country: string, revision: number, extractorSha: string): boolean {
    return entry !== null && entry.title === title && entry.country === country && entry.revision === revision && entry.extractorSha === extractorSha;
}

export function cachedContent(entry: CacheEntry | null, title: string, country: string, contentSha: string, extractorSha: string): boolean {
    return entry !== null && entry.title === title && entry.country === country && entry.contentSha === contentSha && entry.extractorSha === extractorSha;
}
