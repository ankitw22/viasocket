import Link from 'next/link';
import { DOCS_NAV, docHref } from '../nav';

// The left column of every /docs page: each section and its pages, the current one marked.
export function DocsSidebar({ current }) {
    return (
        <nav aria-label="Docs" className="hidden lg:block sticky top-[76px] py-10 max-h-[calc(100vh-76px)] overflow-y-auto pr-2">
            {DOCS_NAV.map((g) => (
                <div key={g.title}>
                    <h2 className="font-docs-mono text-[11px] tracking-[0.1em] uppercase text-docs-muted m-0 mb-3 font-medium">{g.title}</h2>
                    <ol className="list-none m-0 mb-6 p-0 flex flex-col gap-[7px]">
                        {g.pages.map((p) => {
                            const active = p.path === current;
                            const cls = `no-underline text-[14px] leading-[1.4] block border-l-2 pl-[11px] hover:text-docs-accent hover:border-docs-accent ${
                                active ? 'text-docs-ink font-semibold border-docs-accent' : 'text-docs-muted border-docs-rule'
                            }`;
                            return (
                                <li key={p.href || p.path}>
                                    {p.href ? (
                                        <a href={p.href} className={cls} target="_blank" rel="noopener noreferrer">
                                            {p.title} ↗
                                        </a>
                                    ) : (
                                        <Link href={docHref(p.path)} aria-current={active ? 'page' : undefined} className={cls}>
                                            {p.title}
                                        </Link>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ))}
        </nav>
    );
}
