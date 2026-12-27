import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { networkInterfaces, hostname } from 'node:os';

function pwaBannerPlugin(): Plugin {
  return {
    name: 'pwa-banner-plugin',
    configureServer(server) {
      server.httpServer?.once('listening', () => {
        setTimeout(() => {
          const nets = networkInterfaces();
          const ips: { name: string; ip: string }[] = [];

          for (const name of Object.keys(nets)) {
            for (const net of nets[name] ?? []) {
              if (net.family === 'IPv4' && !net.internal) {
                ips.push({ name, ip: net.address });
              }
            }
          }

          // Prioriza IPs comuns de Wi-Fi / LAN doméstica (192.168.x.x ou 10.x.x.x)
          const wifiIp =
            ips.find(
              (i) =>
                (i.ip.startsWith('192.168.') && !i.ip.startsWith('192.168.144.')) ||
                i.ip.startsWith('10.0.') ||
                i.ip.startsWith('172.16.'),
            )?.ip ?? ips[0]?.ip ?? '192.168.x.x';

          const localHostname = hostname().toLowerCase();

          console.log('\n  ╭─────────────────────────────────────────────────────────────╮');
          console.log('  │  📱 \x1b[1m\x1b[36mHEALTH TRACKER - ENDEREÇOS DE ACESSO AO PWA\x1b[0m             │');
          console.log('  ├─────────────────────────────────────────────────────────────┤');
          console.log(`  │  📱 \x1b[1mNo Celular (Mesmo Wi-Fi):\x1b[0m   \x1b[33mhttp://${wifiIp}:5173/\x1b[0m`);
          console.log(`  │  🔗 \x1b[1mNo Celular (Via mDNS):\x1b[0m      \x1b[35mhttp://${localHostname}.local:5173/\x1b[0m`);
          console.log('  │  💻 \x1b[1mNo Computador (Desktop):\x1b[0m    \x1b[32mhttp://localhost:5173/\x1b[0m');
          console.log('  │                                                             │');
          console.log('  │  📖 \x1b[90mDocumentação Swagger API:\x1b[0m   \x1b[90mhttp://localhost:3333/docs\x1b[0m');
          console.log('  │  💓 \x1b[90mHealth Check da API:\x1b[0m        \x1b[90mhttp://localhost:3333/api/health\x1b[0m');
          console.log('  ╰─────────────────────────────────────────────────────────────╯\n');
        }, 200);
      });
    },
  };
}

// Vite config: dev server proxies /api e /uploads para o back-end Fastify
// local, e o plugin PWA gera manifest + service worker para instalação
// offline-first (100% local, sem dependências externas).
export default defineConfig({
  plugins: [
    react(),
    pwaBannerPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Health Tracker',
        short_name: 'Health Tracker',
        description:
          'Acompanhamento local e privado de humor, medicamentos, sintomas, sono e refeições.',
        theme_color: '#0f172a',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'pt-BR',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Dados de saúde não devem ser cacheados agressivamente; cacheamos
        // apenas o shell do app (HTML/CSS/JS) para funcionamento offline.
        // Chamadas a /api, /uploads e /docs sempre vão direto para o servidor local.
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/docs(?:\/|$)/],
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico}'],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: false,
    host: true,
    allowedHosts: [`${hostname().toLowerCase()}.local`, 'localhost'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3333',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:3333',
        changeOrigin: true,
      },
    },
  },
  // Usado por `vite preview` (build de produção), que é como testamos o
  // PWA real (com service worker) a partir do celular na mesma rede Wi-Fi.
  preview: {
    port: 4173,
    host: true,
    allowedHosts: [`${hostname().toLowerCase()}.local`, 'localhost'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3333',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:3333',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query'],
          charts: ['recharts'],
        },
      },
    },
  },
});
