import { expect, test } from 'bun:test';
import { modelLoader } from '../src/modelSession.ts';

test('each model is initialised only once, including simultaneous requests', async () => {
    let loads = 0;
    const model = { name: 'model' };
    const get = modelLoader(async () => { loads += 1; return model; });
    const first = get();
    expect(get()).toBe(first);
    expect(await first).toBe(model);
    for (let index = 0; index < 20; index += 1) expect(await get()).toBe(model);
    expect(loads).toBe(1);
});

test('failed optional generator load is not retried for every question', async () => {
    let loads = 0;
    const get = modelLoader(async () => { loads += 1; throw new Error('Unavailable'); });
    for (let index = 0; index < 20; index += 1) expect(await get().then(() => 'unexpected success', (error: Error) => error.message)).toBe('Unavailable');
    expect(loads).toBe(1);
});

test('required classifier retries a failed initialisation but retains a successful model', async () => {
    let loads = 0;
    const get = modelLoader(async () => {
        loads += 1;
        if (loads === 1) throw new Error('Unavailable');
        return 'ready';
    }, true);
    expect(await get().then(() => 'unexpected success', (error: Error) => error.message)).toBe('Unavailable');
    expect(await get()).toBe('ready');
    expect(await get()).toBe('ready');
    expect(loads).toBe(2);
});
