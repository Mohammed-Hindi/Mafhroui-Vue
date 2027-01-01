import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

const PUBLIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/projects', changefreq: 'weekly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/team', changefreq: 'monthly', priority: '0.6' }
]

function seoSiteUrl(siteUrl) {
  const robots = `# منصة مسار — إدارة مشاريع التخرج
# نسمح بأرشفة الصفحات العامة فقط، ونمنع لوحات التحكم وصفحات المصادقة

User-agent: *
Allow: /$
Allow: /projects
Allow: /about
Allow: /team

# مناطق خاصة لا تُؤرشَف (لوحات التحكم والمصادقة)
Disallow: /login
Disallow: /reset-password
Disallow: /committee
Disallow: /supervisor
Disallow: /student
Disallow: /super-admin
Disallow: /403

Sitemap: ${siteUrl}/sitemap.xml
`

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PUBLIC_PAGES.map((p) => `  <url>
    <loc>${siteUrl}${p.path}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('\n')}
</urlset>
`

  return {
    name: 'seo-site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
    }
  }
}

function contentPolicy(apiBase) {
  const api = new URL(apiBase).origin
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${api}`,
    `connect-src 'self' blob: data: ${api}`,
    "frame-src 'self' blob: https://www.youtube.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')

  return {
    name: 'content-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
      { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head' }
    ]
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_PUBLIC_URL || 'https://masar.slidd.app').replace(/\/+$/, '')

  return {
    plugins: [vue({ template: { compilerOptions: { comments: false } } }), seoSiteUrl(siteUrl), contentPolicy(env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api')],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 5173,
      open: true
    }
  }
})
