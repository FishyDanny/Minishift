import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

/**
 * The public origin this site is served from, without a trailing slash.
 *
 * It has to be a build-time value because canonical tags, Open Graph URLs and
 * the sitemap are absolute by specification — a static page cannot work its own
 * origin out at runtime. The default is where the site is actually served,
 * the Cloudflare Pages project, which is also the origin the old standalone
 * minishift-site repo's static robots.txt and sitemap.xml used. Set
 * VITE_SITE_URL to override it, for example once a custom domain is attached.
 * (`minishift.app`, the earlier default from `docs/DEPLOY.md`, does not
 * resolve, so canonical tags pointing at it would have sent search engines
 * nowhere.)
 *
 * Getting this wrong is not cosmetic. A canonical tag pointing at another host
 * asks search engines to index that host instead of this one, and Open Graph
 * URLs decide which image a LinkedIn share card pulls.
 */
const siteUrl = (
  process.env.VITE_SITE_URL ?? 'https://s72-minishift-site.pages.dev'
).replace(/\/$/, '');

const ROUTES = [
  { path: '/', changefreq: 'monthly', priority: '1.0' },
  { path: '/pricing/', changefreq: 'monthly', priority: '0.9' },
  { path: '/privacy/', changefreq: 'yearly', priority: '0.5' },
  { path: '/compare/', changefreq: 'monthly', priority: '0.6' },
] as const;

/**
 * Generates robots.txt and sitemap.xml against the configured origin.
 *
 * These used to be static files under public/, which meant the origin was
 * baked in at author time and silently followed the site to every new host.
 */
function seoFiles(): Plugin {
  return {
    name: 'minishift-seo-files',
    // Substitute the origin into canonical, og:url and og:image. Vite's own
    // %VAR% substitution only reads .env files, so a VITE_SITE_URL exported by
    // a CI job or a hosting provider would be silently ignored.
    transformIndexHtml(html) {
      return html.split('%SITE_URL%').join(siteUrl);
    },
    generateBundle() {
      const urls = ROUTES.map(
        ({ path, changefreq, priority }) =>
          `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
      ).join('\n');

      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });

      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoFiles()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(projectRoot, 'index.html'),
        pricing: resolve(projectRoot, 'pricing/index.html'),
        privacy: resolve(projectRoot, 'privacy/index.html'),
        compare: resolve(projectRoot, 'compare/index.html'),
      },
    },
  },
});
