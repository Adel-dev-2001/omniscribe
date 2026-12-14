import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  APP_AUTHOR,
  APP_DESCRIPTION,
  APP_NAME,
  APP_TITLE,
  AUTHOR_URL,
  REPO_URL,
  SITE_URL
} from './src/lib/siteMeta';

const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
  version: string;
};

// Single CSP definition injected into index.html for both dev and production builds.
export function buildCspPolicy(isDev: boolean): string {
  const directives = [
    "default-src 'self'",
    isDev ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
    // html2canvas injects a runtime <style> element during PDF capture; GitHub Pages cannot set nonces.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    isDev
      ? "connect-src 'self' ws: wss: https://generativelanguage.googleapis.com"
      : 'connect-src https://generativelanguage.googleapis.com'
  ];
  return directives.join('; ');
}

function siteMetadataPlugin(): Plugin {
  let isDev = false;
  return {
    name: 'omniscribe-site-meta',
    configResolved(config) {
      isDev = config.command === 'serve';
    },
    transformIndexHtml(html) {
      const metaTag = `<meta http-equiv="Content-Security-Policy" content="${buildCspPolicy(isDev)}" />`;
      const replacements: Record<string, string> = {
        '<!--CSP_META-->': metaTag,
        __SITE_URL__: SITE_URL,
        __REPO_URL__: REPO_URL,
        __AUTHOR_URL__: AUTHOR_URL,
        __APP_NAME__: APP_NAME,
        __APP_TITLE__: APP_TITLE,
        __APP_DESCRIPTION__: APP_DESCRIPTION,
        __APP_AUTHOR__: APP_AUTHOR,
        __APP_VERSION__: pkg.version
      };

      let result = html;
      for (const [token, value] of Object.entries(replacements)) {
        result = result.split(token).join(value);
      }
      return result;
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      const sitemapXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${SITE_URL}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '  </url>',
        '</urlset>',
        ''
      ].join('\n');

      const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`;

      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt });
    }
  };
}

export default defineConfig({
  plugins: [react(), siteMetadataPlugin()],
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react']
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  },
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/*.d.ts',
        'src/types/**',
        'src/i18n/types.ts',
        'src/styles/**'
      ],
      reporter: ['text', 'html']
    }
  }
});
