import { defineConfig, passthroughImageService } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  // Forms here are a few hundred bytes.
  adapter: node({ mode: 'standalone', bodySizeLimit: 32 * 1024 }),
  session: false,
  // The photos are already cut to size, so the server never spends time resizing.
  image: { service: passthroughImageService() },
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  // The security policy below refuses fonts and scripts tucked inside other files.
  vite: { build: { assetsInlineLimit: 0 } },
  security: {
    // src/middleware.ts checks every kind of request, and works behind the proxy.
    checkOrigin: false,
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-src https://www.google.com https://maps.google.com",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
      ],
    },
  },
});
