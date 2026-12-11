import Link from 'next/link';
import { DocsSidebar } from './_components/Sidebar';
import { docUrl } from './source';

export const runtime = 'edge';

const TITLE = 'viaSocket Docs';
const DESCRIPTION =
    "Let your product and its AI work inside the apps your users already use: connect 2,300+ apps, run their actions, hear their events, and run automations, AI and login, without building or maintaining integrations.";

export const metadata = {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: docUrl(''), types: { 'text/markdown': 'https://viasocket.com/docs/skill.md' } },
    openGraph: { title: TITLE, description: DESCRIPTION, url: docUrl(''), siteName: 'viaSocket', type: 'website' },
};

const START = [
    { title: 'What is viaSocket', path: 'concepts', text: 'How it works, what it saves your team, how it stays safe, and the terms used across these docs.' },
    { title: 'Quickstart', path: 'quickstart', text: 'Connect a test Slack account, send a message as that user and hear new messages, in about 15 minutes.' },
    { title: 'Set up with a coding agent', path: 'coding-agents', text: 'Paste one prompt into Cursor, Claude Code or Codex and have it built and tested with you.' },
    { title: 'Which path fits you', path: 'choose-your-path', text: 'Match what your product needs to the page that covers it.' },
];

const AREAS = [
    { title: 'Apps in your product', path: 'skill/app-integrations', text: "Your users connect Gmail, Slack, HubSpot and more; your product runs actions and hears events as each user." },
    { title: 'Your integrations page', path: 'catalog-api', text: 'Every app, with a Connect button and a form for each action, in your own design.' },
    { title: 'Automations', path: 'automations', text: 'Flows that run on a schedule, on an app event or on a call: for each user, built by your users, or your own.' },
    { title: 'AI', path: 'ai', text: 'A chat assistant or an AI feature with no model key of your own, tools for your own agent, and memory.' },
    { title: 'MCP', path: 'skill/mcp', text: 'Your product as an MCP server people add to Claude, ChatGPT or Cursor, with your own login.' },
    { title: 'Login and organizations', path: 'skill/login-and-orgs', text: 'Sign-up, login, teams and roles for your product, with no passwords to store.' },
    { title: 'Reference', path: 'apps-api', text: 'Every Apps API call, the Workspace API, built-in actions and utilities.' },
    { title: 'Build an app on viaSocket', path: 'skill/plugs', text: 'List your own service as an app, so anyone on viaSocket can connect to it.' },
];

function Card({ item }) {
    return (
        <Link href={`/docs/${item.path}`} className="block no-underline bg-white border border-docs-rule rounded-lg p-5 hover:border-docs-accent">
            <span className="block text-docs-ink font-semibold text-[16.5px] mb-1.5">{item.title}</span>
            <span className="block text-docs-muted text-[14.5px] leading-[1.5]">{item.text}</span>
        </Link>
    );
}

export default function DocsHome() {
    return (
        <div className="max-w-[1280px] mx-auto px-[clamp(20px,5vw,64px)] pb-16 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-0 lg:gap-12 items-start">
            <DocsSidebar current="" />
            <main className="py-10 min-w-0">
                <p className="font-docs-mono text-[12px] tracking-[0.08em] uppercase text-docs-muted m-0 mb-3">Docs</p>
                <h1 className="text-[clamp(30px,4.6vw,44px)] leading-[1.1] font-bold tracking-[-0.02em] m-0 max-w-[22ch] [text-wrap:balance]">
                    Put your product to work in the apps your users already use
                </h1>
                <p className="text-[clamp(17px,2vw,19px)] leading-[1.55] text-docs-muted max-w-[64ch] mt-4 mb-0">{DESCRIPTION}</p>

                <h2 className="text-[22px] font-semibold tracking-[-0.01em] mt-12 mb-4">Get started</h2>
                <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))]">
                    {START.map((i) => (
                        <Card key={i.path} item={i} />
                    ))}
                </div>

                <h2 className="text-[22px] font-semibold tracking-[-0.01em] mt-12 mb-4">What you can build</h2>
                <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))]">
                    {AREAS.map((i) => (
                        <Card key={i.path} item={i} />
                    ))}
                </div>

                <div className="mt-12 border border-docs-rule rounded-lg bg-white p-5 max-w-[72ch]">
                    <p className="font-semibold m-0 mb-1.5">For AI agents and coding tools</p>
                    <p className="text-docs-muted text-[14.5px] leading-[1.6] m-0">
                        Every page here is also Markdown at the same address with <code className="font-docs-mono text-[0.9em]">.md</code> on the end. Start with{' '}
                        <a href="/docs/skill.md" className="text-docs-accent">/docs/skill.md</a>, or the site index at{' '}
                        <a href="/llms.txt" className="text-docs-accent">/llms.txt</a>.
                    </p>
                </div>
            </main>
        </div>
    );
}
