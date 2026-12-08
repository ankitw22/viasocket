// Builds src/data/blogs.json from the Markdown posts in _posts/blogs, for the /blogs pages.
// The pages run on the edge and can't read files, so the posts are bundled as JSON.
// Runs before `npm run dev` and `npm run build`; run it by hand after editing a post while the dev server is up:
//   node build-utilities/generate-blogs.js
// Files starting with "_" (like _template.md) and posts with `draft: true` are left out.
// The Markdown is turned into HTML here (GitHub-flavoured: tables, strikethrough, autolinks);
// raw HTML in a post is escaped, not rendered. A "## FAQ" section with "### question" headings
// becomes toggles, and the "##" headings become the quicklinks at the top of the post.
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const yaml = require('js-yaml');

const POSTS_DIR = path.resolve('_posts/blogs');
const OUT_FILE = path.resolve('src/data/blogs.json');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AUTHORS_DIR = path.resolve('public/blogs/authors');
// Plain-text outputs for AI tools: public/blogs/<slug>.md, the blog list in public/llms.txt and public/llms-full.txt.
const BLOG_MD_DIR = path.resolve('public/blogs');
const LLMS_FILE = path.resolve('public/llms.txt');
const LLMS_FULL_FILE = path.resolve('public/llms-full.txt');
const BLOGS_URL = 'https://viasocket.com/blogs';
const LLMS_START = '<!-- blogs:start -->';
const LLMS_END = '<!-- blogs:end -->';
const LLMS_BLOCK = /<!-- blogs:start -->[\s\S]*?<!-- blogs:end -->/;

// A writer's photo is found by name: "Abhijeet Singh" → public/blogs/authors/abhijeet-singh.jpg (or .png / .webp).
function authorImage(name) {
    if (!name) return '';
    const base = name
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const ext = ['jpg', 'jpeg', 'png', 'webp'].find((e) => fs.existsSync(path.join(AUTHORS_DIR, `${base}.${e}`)));
    return ext ? `/blogs/authors/${base}.${ext}` : '';
}

// Links leaving viasocket.com open in a new tab; images load lazily.
function finishHtml(html) {
    return html
        .replace(/<a href="(https?:\/\/[^"]+)"/g, (tag, href) =>
            /^https?:\/\/([a-z0-9-]+\.)*viasocket\.com(\/|$)/i.test(href) ? tag : `${tag} target="_blank" rel="noopener noreferrer"`
        )
        .replace(/<img /g, '<img loading="lazy" ');
}

const FAQ_HEADING = /<h2>(?:FAQs?|Frequently asked questions)<\/h2>/i;
const stripTags = (html) =>
    html
        .replace(/<[^>]+>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#x27;|&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim();

// A "## FAQ" section: each "### question" and the text under it becomes a toggle (<details>), and the
// questions are kept for the page's FAQPage structured data. The section ends at the next ## heading.
function faqToggles(html) {
    const head = html.match(FAQ_HEADING);
    if (!head) return { html, faqs: [] };
    const start = head.index + head[0].length;
    const next = html.slice(start).search(/<h2>/);
    const end = next === -1 ? html.length : start + next;
    const parts = html.slice(start, end).split(/<h3>([\s\S]*?)<\/h3>/);
    if (parts.length < 3) return { html, faqs: [] };

    const faqs = [];
    let section = parts[0].trim() ? `${parts[0].trim()}\n` : '';
    section += '<div class="faq">\n';
    for (let i = 1; i < parts.length; i += 2) {
        const question = parts[i];
        const answer = (parts[i + 1] || '').trim();
        faqs.push({ q: stripTags(question), a: stripTags(answer) });
        section += `<details${i === 1 ? ' open' : ''}><summary>${question}</summary>\n${answer}\n</details>\n`;
    }
    section += '</div>\n';
    return { html: html.slice(0, start) + '\n' + section + html.slice(end), faqs };
}

// Every "##" heading gets an id (from its text) so the quicklinks at the top of the post can jump to it.
function headingIds(html) {
    const toc = [];
    const used = new Set();
    const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
        const text = stripTags(inner);
        const base =
            text
                .toLowerCase()
                .replace(/['’]/g, '')
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '') || 'section';
        let id = base;
        for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
        used.add(id);
        toc.push({ id, text });
        return `<h2 id="${id}">${inner}</h2>`;
    });
    return { html: out, toc };
}

function withSections(html) {
    const { html: withFaq, faqs } = faqToggles(html);
    const { html: out, toc } = headingIds(withFaq);
    return { html: out, toc, faqs };
}

// The plain-text copy served at /blogs/<slug>.md: "# Title", the description, the dates, the canonical URL, then the body.
// A body that already opens with its own "# " heading keeps it instead of getting a second one.
function plainMarkdown({ slug, title, description, date, updated, body }) {
    const lines = body.split('\n');
    const hasH1 = /^# /.test(lines[0]);
    const head = hasH1 ? lines[0] : `# ${title}`;
    const rest = (hasH1 ? lines.slice(1) : lines).join('\n').trim();
    const dates = updated !== date ? `Published: ${date} · Updated: ${updated}` : `Published: ${date}`;
    return [head, '', description, '', dates, `Canonical: ${BLOGS_URL}/${slug}`, '', rest, ''].join('\n');
}

function readPost(file, toHtml) {
    const slug = file.replace(/\.md$/, '');
    const { data, content } = matter(fs.readFileSync(path.join(POSTS_DIR, file), 'utf8'), {
        engines: { yaml: (s) => yaml.load(s, { schema: yaml.JSON_SCHEMA }) },
    });
    const problems = [];
    if (!SLUG.test(slug)) problems.push('the file name must be lowercase words joined by hyphens, like my-first-post.md');
    if (!data.title) problems.push('missing "title"');
    if (!data.date || Number.isNaN(Date.parse(data.date))) problems.push('missing or invalid "date" (use YYYY-MM-DD)');
    if (data.updated && Number.isNaN(Date.parse(data.updated))) problems.push('"updated" must be a date (YYYY-MM-DD)');
    if (problems.length) throw new Error(`_posts/blogs/${file}: ${problems.join('; ')}`);

    const words = content.split(/\s+/).filter(Boolean).length;
    const title = String(data.title);
    const description = data.description ? String(data.description) : '';
    const date = new Date(data.date).toISOString().slice(0, 10);
    const updated = data.updated ? new Date(data.updated).toISOString().slice(0, 10) : date;
    const body = content.trim();
    return {
        slug,
        title,
        description,
        date,
        updated,
        docs: data.docs ? String(data.docs) : '',
        md: plainMarkdown({ slug, title, description, date, updated, body }),
        author: data.author ? String(data.author) : '',
        authorImage: authorImage(data.author ? String(data.author) : ''),
        category: data.category ? String(data.category) : '',
        image: data.image ? String(data.image) : '',
        draft: data.draft === true,
        minutes: Math.max(1, Math.round(words / 220)),
        ...withSections(toHtml(content.trim())),
    };
}

async function generateBlogs() {
    const { micromark } = await import('micromark');
    const { gfm, gfmHtml } = await import('micromark-extension-gfm');
    const toHtml = (md) => finishHtml(micromark(md, { extensions: [gfm()], htmlExtensions: [gfmHtml()] }));

    const files = fs.existsSync(POSTS_DIR) ? fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md') && !f.startsWith('_')) : [];
    const posts = files
        .map((f) => readPost(f, toHtml))
        .filter((p) => !p.draft)
        .map(({ draft, ...p }) => p)
        .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

    fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    const json = posts.map(({ md, ...p }) => p);
    fs.writeFileSync(OUT_FILE, `${JSON.stringify({ _comment: 'Generated from _posts/blogs by build-utilities/generate-blogs.js. Edit the Markdown, not this file.', posts: json }, null, 2)}\n`);

    // One .md per post, served at /blogs/<slug>.md. Copies of posts that were removed or made drafts are deleted.
    const keep = new Set(posts.map((p) => `${p.slug}.md`));
    for (const f of fs.readdirSync(BLOG_MD_DIR)) {
        if (f.endsWith('.md') && !keep.has(f)) fs.unlinkSync(path.join(BLOG_MD_DIR, f));
    }
    for (const p of posts) fs.writeFileSync(path.join(BLOG_MD_DIR, `${p.slug}.md`), p.md);

    // llms.txt lists the posts between its markers; llms-full.txt is llms.txt followed by every post in full.
    const llmsText = fs.readFileSync(LLMS_FILE, 'utf8');
    if (!LLMS_BLOCK.test(llmsText)) throw new Error(`public/llms.txt needs the ${LLMS_START} and ${LLMS_END} markers`);
    const blogList = posts.map((p) => `- [${p.title}](${BLOGS_URL}/${p.slug}.md): ${p.description}`).join('\n');
    const llms = llmsText.replace(LLMS_BLOCK, `${LLMS_START}\n## Blog\n\n${blogList}\n${LLMS_END}`);
    fs.writeFileSync(LLMS_FILE, llms);
    fs.writeFileSync(LLMS_FULL_FILE, `${llms.trimEnd()}\n\n${posts.map((p) => p.md.trimEnd()).join('\n\n---\n\n')}\n`);

    console.log(`[blogs] ${posts.length} post${posts.length === 1 ? '' : 's'} written to src/data/blogs.json, public/blogs/*.md, public/llms.txt and public/llms-full.txt`);
}

generateBlogs().catch((err) => {
    console.error(`[blogs] ${err.message}`);
    process.exit(1);
});
