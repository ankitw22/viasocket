'use client';

import { useState } from 'react';

// Under the title of every docs page: the page as Markdown, copied or opened, and a link that asks ChatGPT or Claude
// about it. People paste docs into their coding agent; this keeps the Markdown one click away.
export function PageActions({ mdPath, mdUrl }) {
    const [state, setState] = useState('idle');

    async function copy() {
        try {
            const text = await fetch(mdPath).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
            await navigator.clipboard.writeText(text);
            setState('done');
        } catch {
            setState('failed');
        }
        setTimeout(() => setState('idle'), 1800);
    }

    const prompt = encodeURIComponent(`Read ${mdUrl} and help me build with viaSocket.`);
    const btn =
        'inline-flex items-center gap-1.5 font-docs-mono text-[12px] px-2.5 py-[5px] rounded border border-docs-rule bg-docs-surface text-docs-muted no-underline cursor-pointer hover:text-docs-accent hover:border-docs-accent';

    return (
        <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={btn}>
                {state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy page as Markdown'}
            </button>
            <a href={mdPath} className={btn}>
                View as Markdown
            </a>
            <a href={`https://chatgpt.com/?q=${prompt}`} target="_blank" rel="noopener noreferrer" className={btn}>
                Open in ChatGPT
            </a>
            <a href={`https://claude.ai/new?q=${prompt}`} target="_blank" rel="noopener noreferrer" className={btn}>
                Open in Claude
            </a>
        </div>
    );
}
