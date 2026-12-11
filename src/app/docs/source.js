import local from '@/data/docs-local.json';
import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';

// Where every /docs page's Markdown comes from. Pages written for this site are bundled (_posts/docs); every other
// page is read from the docs service, the flow documentation worker that answers viasocket.com/docs today.
// Once Cloudflare sends /docs to this site, DOCS_SOURCE_ORIGIN must be that worker's own address, not viasocket.com,
// or this site would ask itself (PROXY_HEADER stops that loop with a 508).
export const DOCS_SOURCE_ORIGIN = (process.env.DOCS_SOURCE_ORIGIN || 'https://viasocket.com/docs').replace(/\/+$/, '');
export const PROXY_HEADER = 'x-viasocket-docs-proxy';
const SITE = 'https://viasocket.com';
const PATH = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;

/** A requested path is safe to pass on: no "..", no empty segments, no query. */
export const isDocPath = (path) => path === '' || (PATH.test(path) && !path.split('/').includes('..'));

/**
 * The page's Markdown, as agents get it. { status: 200, markdown, local } or { status: 404 | 502 | 508 }.
 * `query` (only `format` and `search`) is passed on to the docs service, which serves the Node.js version
 * (?format=sdk) and filters app pages (?search=) itself.
 */
export async function getDocMarkdown(path, { query = '', incoming } = {}) {
    if (!isDocPath(path)) return { status: 404 };
    const key = path === '' ? 'index' : path;
    if (!query && local.pages[key]) return { status: 200, markdown: local.pages[key], local: true };
    if (incoming?.get(PROXY_HEADER)) return { status: 508 };

    const target = `${DOCS_SOURCE_ORIGIN}/${path === '' ? 'skill' : path}.md${query}`;
    try {
        const res = await fetch(target, {
            headers: { accept: 'text/markdown, text/plain;q=0.9', [PROXY_HEADER]: '1', 'user-agent': 'viasocket-website-docs' },
            signal: AbortSignal.timeout(8000),
        });
        if (res.status === 404 || res.status === 400) return { status: 404 };
        if (!res.ok) return { status: 502 };
        const markdown = await res.text();
        // The docs service answers some unknown paths with a 200 HTML page; only Markdown counts.
        if (/^\s*<(!doctype|html)/i.test(markdown)) return { status: 404 };
        return { status: 200, markdown, local: false };
    } catch (err) {
        console.error('[docs] could not read', target, err.message);
        return { status: 502 };
    }
}

const decode = (s) =>
    s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const stripTags = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function frontMatter(markdown) {
    const m = /^---\n([\s\S]*?)\n---\n?/.exec(markdown);
    if (!m) return { data: {}, body: markdown };
    const data = {};
    for (const line of m[1].split('\n')) {
        const kv = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
        if (kv && kv[2] && kv[2] !== '>-' && kv[2] !== '|') data[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    }
    return { data, body: markdown.slice(m[0].length) };
}

// A link to another docs page opens its HTML page here; any other link is left as written.
function docLink(href) {
    const m = /^https:\/\/viasocket\.com\/docs\/([^?#]+?)\.md(#[^"]*)?$/.exec(href);
    if (m) return `/docs/${m[1] === 'skill' ? 'skill' : m[1]}${m[2] || ''}`;
    if (href === 'https://viasocket.com/docs' || href === 'https://viasocket.com/docs/') return '/docs';
    return href;
}

/**
 * The page for people: title, description, HTML, headings. Lines written only for agents are left out of the HTML
 * (they stay in the .md): "Back to the skill: …", "Contents: …" and the closing END OF PAGE.
 */
export function renderDoc(markdown, path) {
    const { data, body } = frontMatter(markdown);
    let text = body
        .replace(/^Back to the skill:.*$/gm, '')
        .replace(/^Contents:.*$/gm, '')
        .replace(/^END OF PAGE\s*$/gm, '')
        .trim();

    const h1 = /^#\s+(.+)$/m.exec(text);
    const title = data.title || (h1 ? h1[1].replace(/`/g, '').trim() : path || 'viaSocket docs');
    if (h1) text = text.replace(h1[0], '').trim();

    // No description in front matter: the opening paragraph becomes the summary under the title, and is left out of
    // the body so it isn't read twice.
    let description = data.description || '';
    if (!description) {
        const blocks = text.split(/\n{2,}/);
        const first = blocks[0]?.trim() || '';
        if (first && !/^(#|>|```|\||- |\* |\d+\. )/.test(first)) {
            description = stripTags(micromark(first));
            text = blocks.slice(1).join('\n\n');
        }
    }

    let html = micromark(text, { extensions: [gfm()], htmlExtensions: [gfmHtml()] });
    html = html.replace(/<a href="([^"]+)"/g, (_, href) => {
        const to = docLink(decode(href));
        const external = /^https?:\/\//.test(to) && !/^https?:\/\/([a-z0-9-]+\.)*viasocket\.com(\/|$)/i.test(to);
        return `<a href="${to.replace(/"/g, '&quot;')}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
    });

    const toc = [];
    const used = new Set();
    html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
        const label = stripTags(inner);
        const base = label.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
        let id = base;
        for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
        used.add(id);
        toc.push({ id, text: label });
        return `<h2 id="${id}">${inner}</h2>`;
    });

    return { title, description, metaDescription: shorten(description), updated: data.updated || '', html, toc };
}

// Search results show about 160 characters: cut at a sentence, else a word.
function shorten(text, max = 160) {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const stop = cut.lastIndexOf('. ');
    return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

export const docUrl = (path) => `${SITE}/docs${path ? `/${path}` : ''}`;
