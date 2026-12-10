import { notFound } from 'next/navigation';
import { DocView } from '../_components/DocView';
import { docUrl, getDocMarkdown, renderDoc } from '../source';

export const runtime = 'edge';

async function load(params) {
    const { path = [] } = await params;
    const p = path.map(decodeURIComponent).join('/');
    const doc = await getDocMarkdown(p);
    if (doc.status === 404) return { path: p, notFound: true };
    if (doc.status !== 200) throw new Error(`docs source answered ${doc.status} for ${p}`);
    return { path: p, doc: renderDoc(doc.markdown, p) };
}

export async function generateMetadata({ params }) {
    const { path, doc, notFound: missing } = await load(params);
    if (missing) return { title: 'Page not found · viaSocket Docs' };
    const url = docUrl(path);
    const title = `${doc.title} · viaSocket Docs`;
    return {
        title,
        description: doc.metaDescription,
        alternates: { canonical: url, types: { 'text/markdown': `${url}.md` } },
        openGraph: { title, description: doc.metaDescription, url, siteName: 'viaSocket', type: 'article' },
        twitter: { card: 'summary_large_image', title, description: doc.metaDescription },
    };
}

export default async function DocPage({ params }) {
    const { path, doc, notFound: missing } = await load(params);
    if (missing) notFound();
    return <DocView path={path} doc={doc} />;
}
