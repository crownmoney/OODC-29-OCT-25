import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Each build gets a version; the app compares it with /version.json to spot an out-of-date tab.
const BUILD_ID = new Date().toISOString();
const versionFile = () => ({
  name: 'version-file',
  generateBundle(this: any) { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) }); },
});

export default defineConfig(() => {
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        headers: {
          'Cross-Origin-Opener-Policy': 'same-origin-allow-popups'
        }
      },
      plugins: [react(), tailwindcss(), versionFile()],
      define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
