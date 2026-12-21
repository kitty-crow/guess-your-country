import { defineConfig } from 'vite';

export default defineConfig({
    base: './',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2022',
        rollupOptions: {
            input: 'src/app.tsx',
            output: { entryFileNames: 'app.js', chunkFileNames: '[name]-[hash].js', assetFileNames: '[name]-[hash][extname]' }
        }
    },
    worker: { format: 'es' }
});
