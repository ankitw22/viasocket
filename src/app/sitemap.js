import { getAllBlogs } from './lib/blogs';
import { DOCS_NAV, docHref } from './docs/nav';

export const runtime = 'edge';

const SITE_URL = 'https://viasocket.com';

// Every statically-routed page (no [param]/[...slug] segments) in src/app.
// Dynamic pages (integrations, departments, mcp, automations, find-apps,
// features) are covered by the backend's own sitemap instead — see
// build-utilities/generate-robots-txt.js and src/app/robots.txt/route.js.
// Bare /embed and bare /mcp are left out. Middleware redirects them before a
// page renders (live admin list: /embed → / with 301, /mcp → mushrooms with
// 308; src/data/redirects.json still sends /embed to /developers with 308 if
// the admin cannot be reached). They are not indexable destinations.
// /setup-prompt is left out on purpose. It is noindex and linked only from
// SDK emails (src/app/setup-prompt/page.js). Do not add it here, and do not
// Disallow it in robots.txt: crawlers must fetch the page to see the noindex.
const STATIC_ROUTES = [
    '/',
    '/agency-partner',
    '/agency-partner/success',
    '/automations',
    '/black-friday-sale',
    '/blogs',
    '/data-deletion-policy',
    '/data-retention-deletion',
    '/departments',
    '/developers',
    '/developers/apps',
    '/developers/auth',
    '/developers/docs',
    '/embed/actions-for-ai',
    '/embed/actions-via-webhook',
    '/embed/app-integration',
    '/experts',
    '/experts-are-live',
    '/features',
    '/feedback',
    '/free-access-programs',
    '/hire-an-expert',
    '/home',
    '/integrations',
    '/integrations-script',
    '/lifetime-deal',
    '/lifetime-deal/success',
    '/mcp/aiagent',
    '/mcp/saas',
    '/migration/n8n',
    '/migration/relay',
    '/migration/zapier',
    '/pass',
    '/pricing',
    '/privacy',
    '/signup',
    '/support',
    '/terms',
    '/webinar',
    '/workflow-automation-ideas',
    '/workflow-automations',
];

export default function sitemap() {
    const pages = STATIC_ROUTES.map((route) => ({
        url: `${SITE_URL}${route}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
    }));
    // The /blogs posts are bundled with the site (src/data/blogs.json), so they're listed here too.
    const posts = getAllBlogs().map((p) => ({
        url: `${SITE_URL}/blogs/${p.slug}`,
        lastModified: new Date(p.date),
        changeFrequency: 'monthly',
        priority: 0.7,
    }));
    // The /docs pages in the sidebar. App and action pages (/docs/<app>) are not listed yet: there are thousands, and
    // they get their own sitemap once they render well for people.
    const docs = DOCS_NAV.flatMap((g) => g.pages)
        .filter((p) => p.path !== undefined)
        .map((p) => ({ url: `${SITE_URL}${docHref(p.path)}`, lastModified: new Date(), changeFrequency: 'weekly', priority: p.path === '' ? 0.9 : 0.7 }));
    return [...pages, ...posts, ...docs];
}
