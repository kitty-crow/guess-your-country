export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const parse: (input: string) => Json = JSON.parse;

export async function readJson(response: Response): Promise<Json> {
    return parse(await response.text());
}

export function hasFields(value: Json): value is { [key: string]: Json } {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
