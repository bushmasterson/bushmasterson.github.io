import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'assets/js',
    emptyOutDir: true,
    target: 'es2022',
    minify: 'esbuild',
    lib: {
      entry: 'src/ts/main.ts',
      formats: ['es'],
      fileName: () => 'main.js',
    },
  },
  esbuild: {
    legalComments: 'none',
  },
});
