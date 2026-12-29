import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),

      // ── Hỗ trợ Samsung TV / trình duyệt cũ ──────────────────────────────
      // Tạo 2 bundle: modern (ES module) + legacy (nomodule, ES5 fallback)
      // Samsung TV Tizen 5.x dùng Chrome 56 → cần legacy bundle
      legacy({
        targets: [
          'chrome >= 56',   // Samsung TV Tizen 5.0 (2019)
          'safari >= 11',
          'firefox >= 78',
        ],
        additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
        renderLegacyChunks: true,
        polyfills: [
          'es.promise',
          'es.array.iterator',
          'es.object.assign',
          'es.string.includes',
          'es.array.includes',
          'es.array.find',
          'web.url',
        ],
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    // Bản build thật: bỏ log gỡ lỗi + chú thích bản quyền thư viện, không xuất source map (F12 không xem được code gốc)
    esbuild: {
      pure: ['console.log', 'console.debug', 'console.info', 'console.trace'],
      legalComments: 'none' as const,
    },
    build: {
      sourcemap: false,
      // Target Chrome 56+ để hỗ trợ Samsung TV Tizen 5
      target: ['chrome56', 'safari11', 'firefox78'],
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          // Tách thư viện lớn ra file riêng: trình duyệt cache lâu dài, đổi code site không phải tải lại thư viện
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('hls.js')) return 'vendor-hls';
            if (id.includes('@supabase')) return 'vendor-supabase';
            if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
            if (id.includes('motion') || id.includes('framer')) return 'vendor-motion';
            if (id.includes('lucide-react')) return 'vendor-icons';
            return undefined;
          },
        },
      },
    },
  };
});
