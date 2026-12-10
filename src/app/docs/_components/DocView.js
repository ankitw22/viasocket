import Link from 'next/link';
import { DocsSidebar } from './Sidebar';
import { PageActions } from './PageActions';
import { CodeCopy } from './CodeCopy';
import { docHref, docNeighbours, docSection } from '../nav';
import { docUrl } from '../source';

// Styles for the HTML that comes from a page's Markdown.
const prose = [
    'min-w-0 text-[16px] leading-[1.7]',
    '[&_h2]:text-[clamp(21px,2.6vw,25px)] [&_h2]:leading-[1.25] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:scroll-mt-24',
    '[&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_h4]:text-[15px] [&_h4]:font-semibold [&_h4]:mt-5 [&_h4]:mb-2',
    '[&_p]:my-3 [&_p]:max-w-[72ch]',
    '[&_ul]:my-3 [&_ul]:pl-5 [&_ul]:list-disc [&_ul]:max-w-[72ch] [&_ol]:my-3 [&_ol]:pl-5 [&_ol]:list-decimal [&_ol]:max-w-[72ch] [&_li]:my-1.5 [&_li]:marker:text-docs-muted',
    '[&_a]:text-docs-accent [&_a]:underline [&_a]:underline-offset-2 [&_a]:break-words',
    '[&_strong]:font-semibold',
    '[&_code]:font-docs-mono [&_code]:text-[0.88em] [&_code]:bg-docs-surface-2 [&_code]:px-[5px] [&_code]:py-[1px] [&_code]:rounded [&_code]:break-words',
    '[&_pre]:my-4 [&_pre]:bg-[#f5f7fa] [&_pre]:border [&_pre]:border-docs-rule [&_pre]:rounded-md [&_pre]:p-[14px_16px] [&_pre]:overflow-x-auto [&_pre]:font-docs-mono [&_pre]:text-[13px] [&_pre]:leading-[1.6]',
    '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[13px] [&_pre_code]:break-normal',
    '[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[14.5px] [&_table]:block [&_table]:overflow-x-auto',
    '[&_th]:text-left [&_th]:font-semibold [&_th]:bg-docs-surface [&_th]:border [&_th]:border-docs-rule [&_th]:px-3 [&_th]:py-2',
    '[&_td]:align-top [&_td]:border [&_td]:border-docs-rule [&_td]:px-3 [&_td]:py-2 [&_td]:bg-white',
    '[&_blockquote]:border-l-[3px] [&_blockquote]:border-docs-accent [&_blockquote]:bg-docs-accent-soft [&_blockquote]:px-4 [&_blockquote]:py-1 [&_blockquote]:my-4',
].join(' ');

function formatDate(date) {
    const t = Date.parse(date);
    return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** One docs page: sidebar, the page, "On this page". `doc` comes from renderDoc in ../source. */
export function DocView({ path, doc }) {
    const url = docUrl(path);
    const mdPath = `/docs/${path || 'skill'}.md`;
    const { prev, next } = docNeighbours(path);
    const section = docSection(path);
    const ld = [
        { '@context': 'https://schema.org', '@type': 'TechArticle', headline: doc.title, description: doc.description, ...(doc.updated ? { dateModified: doc.updated } : {}), url, mainEntityOfPage: url, publisher: { '@id': 'https://viasocket.com/#organization' } },
        {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Docs', item: docUrl('') },
                { '@type': 'ListItem', position: 2, name: doc.title, item: url },
            ],
        },
    ];

    return (
        <>
            {ld.map((d) => (
                <script key={d['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '\\u003c') }} />
            ))}
            <div className="max-w-[1280px] mx-auto px-[clamp(20px,5vw,64px)] pb-16 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_200px] gap-0 lg:gap-12 items-start">
                <DocsSidebar current={path} />

                <main className="py-10 min-w-0">
                    <p className="font-docs-mono text-[12px] tracking-[0.08em] uppercase text-docs-muted m-0 mb-3">
                        <Link href="/docs" className="text-docs-muted no-underline hover:text-docs-accent">Docs</Link> · {section}
                    </p>
                    <h1 className="text-[clamp(28px,4.2vw,40px)] leading-[1.12] font-bold tracking-[-0.02em] m-0 [text-wrap:balance]">{doc.title}</h1>
                    {doc.description && <p className="text-[clamp(17px,2vw,19px)] leading-[1.55] text-docs-muted max-w-[62ch] mt-3 mb-4">{doc.description}</p>}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pb-6 border-b border-docs-rule mt-4">
                        <PageActions mdPath={mdPath} mdUrl={`https://viasocket.com${mdPath}`} />
                        {doc.updated && (
                            <span className="font-docs-mono text-[12px] text-docs-muted">
                                Updated <time dateTime={doc.updated}>{formatDate(doc.updated)}</time>
                            </span>
                        )}
                    </div>

                    <article id="doc-body" className={prose} dangerouslySetInnerHTML={{ __html: doc.html }} />
                    <CodeCopy containerId="doc-body" />

                    {(prev || next) && (
                        <nav aria-label="Previous and next page" className="mt-12 pt-6 border-t border-docs-rule grid grid-cols-2 gap-4">
                            {prev ? (
                                <Link href={docHref(prev.path)} className="no-underline border border-docs-rule rounded-md p-4 hover:border-docs-accent">
                                    <span className="block font-docs-mono text-[11px] uppercase tracking-[0.08em] text-docs-muted">Previous</span>
                                    <span className="block text-docs-ink font-semibold mt-1">{prev.title}</span>
                                </Link>
                            ) : (
                                <span />
                            )}
                            {next && (
                                <Link href={docHref(next.path)} className="no-underline border border-docs-rule rounded-md p-4 text-right hover:border-docs-accent">
                                    <span className="block font-docs-mono text-[11px] uppercase tracking-[0.08em] text-docs-muted">Next</span>
                                    <span className="block text-docs-ink font-semibold mt-1">{next.title}</span>
                                </Link>
                            )}
                        </nav>
                    )}
                </main>

                {doc.toc.length > 1 && (
                    <nav aria-label="On this page" className="hidden xl:block sticky top-[76px] py-10 max-h-[calc(100vh-76px)] overflow-y-auto">
                        <h2 className="font-docs-mono text-[11px] tracking-[0.1em] uppercase text-docs-muted m-0 mb-3 font-medium">On this page</h2>
                        <ol className="list-none m-0 p-0 flex flex-col gap-[7px]">
                            {doc.toc.map((h) => (
                                <li key={h.id}>
                                    <a href={`#${h.id}`} className="text-docs-muted no-underline text-[13px] leading-[1.4] block hover:text-docs-accent">
                                        {h.text}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>
                )}
            </div>
        </>
    );
}
