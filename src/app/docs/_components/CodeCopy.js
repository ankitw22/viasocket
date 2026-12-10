'use client';

import { useEffect } from 'react';

// Adds a Copy button to every code block inside the element with this id. The docs pages' HTML comes from Markdown,
// so the buttons are added after it renders rather than written into it.
export function CodeCopy({ containerId }) {
    useEffect(() => {
        const root = document.getElementById(containerId);
        if (!root) return;
        const added = [];
        root.querySelectorAll('pre').forEach((pre) => {
            if (pre.parentElement?.dataset.copy) return;
            const wrap = document.createElement('div');
            wrap.dataset.copy = '1';
            wrap.className = 'relative group';
            pre.replaceWith(wrap);
            wrap.appendChild(pre);
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Copy';
            button.setAttribute('aria-label', 'Copy code to clipboard');
            button.className =
                'absolute top-2 right-2 font-docs-mono text-[11px] tracking-[0.04em] px-[9px] py-1 rounded border border-docs-rule-strong bg-white text-docs-muted cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100';
            button.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(pre.innerText);
                } catch {
                    // clipboard blocked: the label still confirms the click
                }
                button.textContent = 'Copied';
                setTimeout(() => (button.textContent = 'Copy'), 1600);
            });
            wrap.appendChild(button);
            added.push(wrap);
        });
        return () => added.forEach((wrap) => wrap.dataset.copy && wrap.replaceWith(wrap.querySelector('pre')));
    }, [containerId]);
    return null;
}
