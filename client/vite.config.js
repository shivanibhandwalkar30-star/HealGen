import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  // When started through `npm run dev:tunnel`, HMR is served through the
  // Cloudflare HTTPS endpoint on port 443 instead of localhost:5173.
  const tunnelMode = process.env.VITE_TUNNEL === 'true';
  const extraAllowedHosts = (process.env.TUNNEL_ALLOWED_HOSTS || '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: tunnelMode,
      allowedHosts: ['.trycloudflare.com', ...extraAllowedHosts],
      ...(tunnelMode
        ? {
            hmr: {
              protocol: 'wss',
              clientPort: 443,
            },
          }
        : {}),
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          xfwd: true,
        },
      },
    },
  };
});
