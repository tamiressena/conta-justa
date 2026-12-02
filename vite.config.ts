import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Gera um único arquivo index.html (tudo embutido), fácil de abrir e compartilhar.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
});
