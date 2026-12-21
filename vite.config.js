import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { ROUTE_META, getPageMeta } from './src/config/pageMeta.js';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMetaContent(html, attrName, attrValue, newContent) {
  const escapedContent = escapeHtml(newContent);
  const pattern = new RegExp(
    `(<meta\\s+[^>]*${attrName}="${attrValue}"[^>]*content=")([^"]*)("[^>]*>)`,
    'i'
  );
  if (pattern.test(html)) {
    return html.replace(pattern, `$1${escapedContent}$3`);
  }
  return html;
}

function injectRouteMeta(html, routePath) {
  const meta = getPageMeta(routePath);
  let output = html;

  output = output.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.fullTitle)}</title>`
  );
  output = output.replace(
    /(<link\s+[^>]*rel="canonical"[^>]*href=")([^"]*)("[^>]*>)/i,
    `$1${escapeHtml(meta.url)}$3`
  );

  output = replaceMetaContent(output, 'name', 'description', meta.description);
  output = replaceMetaContent(output, 'property', 'og:title', meta.ogTitle);
  output = replaceMetaContent(output, 'property', 'og:description', meta.description);
  output = replaceMetaContent(output, 'property', 'og:image', meta.image);
  output = replaceMetaContent(output, 'property', 'og:url', meta.url);
  output = replaceMetaContent(output, 'property', 'og:site_name', meta.siteName);
  output = replaceMetaContent(output, 'name', 'twitter:card', meta.twitterCard);
  output = replaceMetaContent(output, 'name', 'twitter:title', meta.ogTitle);
  output = replaceMetaContent(output, 'name', 'twitter:description', meta.description);
  output = replaceMetaContent(output, 'name', 'twitter:image', meta.image);

  if (meta.noindex && !/<meta\s+[^>]*name="robots"/i.test(output)) {
    output = output.replace(
      /<\/head>/i,
      '    <meta name="robots" content="noindex" />\n  </head>'
    );
  }

  return output;
}

function routeSocialMetaPlugin() {
  let outDir = 'dist';

  return {
    name: 'route-social-meta',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    transformIndexHtml(html, ctx) {
      const requestUrl = ctx?.originalUrl || ctx?.path || '/';
      return injectRouteMeta(html, requestUrl);
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), outDir);
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const baseHtml = fs.readFileSync(indexPath, 'utf-8');

      for (const routePath of Object.keys(ROUTE_META)) {
        const routeHtml = injectRouteMeta(baseHtml, routePath);
        if (routePath === '/') {
          fs.writeFileSync(indexPath, routeHtml, 'utf-8');
        } else {
          const cleanSegment = routePath.replace(/^\/+/, '');
          const routeDir = path.join(distDir, cleanSegment);
          fs.mkdirSync(routeDir, { recursive: true });
          fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf-8');
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), routeSocialMetaPlugin()],
  server: {
    port: 3000,
    open: false,
  },
  build: {
    outDir: 'dist',
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
  },
});
