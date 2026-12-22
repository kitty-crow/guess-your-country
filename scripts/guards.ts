import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const guard = join(root, 'vendor/code-guards');
const cache = join(root, '.cache/code-guards');
const result = spawnSync('bun', ['run', 'guards:strict:bun', '--project', join(root, 'tsconfig.json'), '--include-tests', '--progress', '--format', 'github', '--native-cpu', '--accelerate', 'cache,batch', '--batch-size', '4', '--inference-cache-dir', join(cache, 'windows')], {
    cwd: guard,
    stdio: 'inherit',
    env: { ...process.env, CODE_GUARDS_MODEL_CACHE: join(cache, 'models'), HF_HOME: join(cache, 'huggingface'), CODE_GUARDS_WEBGPU_PYTHON: process.env.CODE_GUARDS_WEBGPU_PYTHON ?? 'python3' }
});
process.exit(result.status ?? 1);
