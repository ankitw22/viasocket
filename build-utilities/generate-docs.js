// Bundles the docs pages written for this site (_posts/docs/<path>.md) into src/data/docs-local.json, so the
// edge-runtime /docs routes can serve them: as HTML at /docs/<path> and as Markdown at /docs/<path>.md.
// Every other /docs page is read from the docs service at request time (src/app/docs/source.js).
// Runs before `npm run dev` and `npm run build`; run it by hand after editing a page while the dev server is up:
//   node build-utilities/generate-docs.js
// Files starting with "_" are left out. Each page needs front matter with title, description and updated (YYYY-MM-DD).
const fs = require('fs');
const path = require('path');

const DOCS_DIR = path.resolve('_posts/docs');
const OUT_FILE = path.resolve('src/data/docs-local.json');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir, prefix = '') {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        if (e.name.startsWith('_') || e.name.startsWith('.')) return [];
        if (e.isDirectory()) return walk(path.join(dir, e.name), `${prefix}${e.name}/`);
        return e.name.endsWith('.md') ? [`${prefix}${e.name.replace(/\.md$/, '')}`] : [];
    });
}

function check(page, text) {
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
    const field = (k) => fm && new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(fm[1])?.[1];
    const problems = [];
    if (!page.split('/').every((s) => SLUG.test(s))) problems.push('use lowercase words joined by hyphens');
    if (!fm) problems.push('missing front matter');
    else {
        if (!field('title')) problems.push('missing "title"');
        if (!field('description')) problems.push('missing "description"');
        if (!field('updated') || Number.isNaN(Date.parse(field('updated')))) problems.push('missing or invalid "updated"');
    }
    if (problems.length) throw new Error(`_posts/docs/${page}.md: ${problems.join('; ')}`);
}

const pages = {};
if (fs.existsSync(DOCS_DIR)) {
    for (const page of walk(DOCS_DIR).sort()) {
        const text = fs.readFileSync(path.join(DOCS_DIR, `${page}.md`), 'utf8');
        check(page, text);
        pages[page] = text.trimEnd() + '\n';
    }
}
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, `${JSON.stringify({ _comment: 'Generated from _posts/docs by build-utilities/generate-docs.js. Edit the Markdown, not this file.', pages }, null, 2)}\n`);
console.log(`[docs] ${Object.keys(pages).length} local page(s) written to src/data/docs-local.json`);
