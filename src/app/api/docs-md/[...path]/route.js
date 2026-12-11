import { getDocMarkdown } from '@/app/docs/source';

export const runtime = 'edge';

// /docs/<path>.md, and /docs/<path> asked for as text/markdown, land here (next.config.js rewrites and
// src/middleware.js). The Markdown is passed through as the docs service wrote it, so agents see no change.
export async function GET(request, { params }) {
    const { path = [] } = await params;
    const keep = new URLSearchParams();
    for (const k of ['format', 'search']) {
        const v = request.nextUrl.searchParams.get(k);
        if (v) keep.set(k, v);
    }
    const query = keep.toString() ? `?${keep}` : '';
    const doc = await getDocMarkdown(path.join('/'), { query, incoming: request.headers });

    if (doc.status !== 200) {
        const msg = { 404: 'No docs page at this address. Start at https://viasocket.com/docs/skill.md\n', 502: 'The docs could not be read just now. Try again shortly.\n', 508: 'Loop detected: DOCS_SOURCE_ORIGIN points back at this site.\n' };
        return new Response(msg[doc.status] || msg[502], { status: doc.status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    return new Response(doc.markdown, {
        headers: {
            'content-type': 'text/markdown; charset=utf-8',
            'cache-control': 'public, max-age=300',
            link: `<https://viasocket.com/docs/${path.join('/')}>; rel="canonical"`,
        },
    });
}
