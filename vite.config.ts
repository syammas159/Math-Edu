import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        includeAssets: [],
        includeManifestIcons: false,
        manifest: {
          id: '/',
          lang: 'id',
          name: 'Math Edu',
          short_name: 'Math Edu',
          description:
            'Aplikasi media pembelajaran matematika interaktif: materi bangun ruang sisi datar, kuis interaktif, peta petualangan, harta karun, spin game, dan jaring-jaring geometri 3D.',
          theme_color: '#1D4E89',
          background_color: '#F7F6F2',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/Math-Edu-Offline.html', '**/assets/aistudio/**', '**/src/assets/**'],
          maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallbackDenylist: [/^\/Math-Edu-Offline\.html$/],
          manifestTransforms: [
            (manifestEntries) => {
              const byUrl = new Map<string, (typeof manifestEntries)[number]>();
              for (const entry of manifestEntries) {
                const existing = byUrl.get(entry.url);
                if (!existing || (existing.revision === null && entry.revision !== null)) {
                  byUrl.set(entry.url, entry);
                }
              }
              const distDir = path.resolve(__dirname, 'dist');
              for (const entry of byUrl.values()) {
                if (!entry.revision) {
                  const filePath = path.resolve(distDir, entry.url.replace(/^\/+/, ''));
                  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
                    entry.revision = crypto
                      .createHash('md5')
                      .update(fs.readFileSync(filePath))
                      .digest('hex');
                  }
                }
              }
              return { manifest: Array.from(byUrl.values()), warnings: [] };
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      viteSingleFile({ removeViteModuleLoader: true }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        enforce: 'post',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const distIndex = path.resolve(distDir, 'index.html');
          const distOfflineHtml = path.resolve(distDir, 'Math-Edu-Offline.html');
          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, distOfflineHtml);
          }
        },
      },
    ],
    build: {
      assetsInlineLimit: 100000000,
      cssCodeSplit: false,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
