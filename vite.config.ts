import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base = env.VITE_BASE_PATH || '/';
  if (!base.startsWith('/') || !base.endsWith('/'))
    throw new Error('VITE_BASE_PATH must begin and end with /');
  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectManifest: { maximumFileSizeToCacheInBytes: 4000000 },
        manifest: {
          name: env.VITE_APP_NAME || 'Prototipno 3D modeliranje',
          short_name: '3D kolegij',
          lang: 'hr',
          description: 'Prostor za učenje i prototipiranje',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#F5F2EC',
          theme_color: '#657B59',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: 'icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
    build: { chunkSizeWarningLimit: 1200 },
  };
});
