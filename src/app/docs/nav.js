// The sidebar of viasocket.com/docs, in the order of the docs-engine spec's map.
// `path` is the page's address under /docs, the same for people (/docs/<path>) and agents (/docs/<path>.md).
// Pages in _posts/docs are written for this site; every other path is read from the docs service (DOCS_SOURCE_ORIGIN).
// `href` is for a page that lives elsewhere and opens there.

export const DOCS_NAV = [
    {
        title: 'Get started',
        pages: [
            { title: 'Overview', path: '' },
            { title: 'What is viaSocket', path: 'concepts' },
            { title: 'Quickstart', path: 'quickstart' },
            { title: 'Set up with a coding agent', path: 'coding-agents' },
            { title: 'Which path fits you', path: 'choose-your-path' },
            { title: 'Keys and projects', path: 'skill/setup' },
        ],
    },
    {
        title: 'Apps in your product',
        pages: [
            { title: 'Overview', path: 'skill/app-integrations' },
            { title: "Connect a user's app", path: 'skill/connect' },
            { title: 'Test connections', path: 'skill/test-connection' },
            { title: 'Actions, options and events', path: 'skill/actions-and-events' },
            { title: 'Manage connections', path: 'skill/manage' },
            { title: 'Alerts', path: 'skill/alerts' },
            { title: 'Your own OAuth app', path: 'skill/own-oauth-app' },
        ],
    },
    {
        title: 'Your integrations page',
        pages: [
            { title: 'The catalog', path: 'catalog-api' },
            { title: 'Action forms', path: 'form-renderer' },
            { title: 'The form engine', path: 'form-renderer/engine' },
        ],
    },
    {
        title: 'Automations',
        pages: [
            { title: 'Automations', path: 'automations' },
            { title: 'Flows your users build', path: 'embed' },
            { title: 'Going native', path: 'skill/going-native' },
            { title: "Your product's own flows", path: 'skill/my-automations' },
            { title: 'AI and approval steps', path: 'skill/ai-steps' },
        ],
    },
    {
        title: 'AI',
        pages: [
            { title: 'AI in your product', path: 'ai' },
            { title: 'Tools, the web and a browser', path: 'ai/tools' },
            { title: 'Streaming', path: 'ai/stream' },
            { title: 'WebSocket', path: 'ai/websocket' },
            { title: 'Webhook', path: 'ai/webhook' },
            { title: 'Batch', path: 'ai/batch' },
            { title: 'Models', path: 'ai/models' },
            { title: 'Files', path: 'ai/files' },
            { title: "The user's Claude account", path: 'ai/claude-account' },
            { title: 'Tools for your own agent', path: 'skill/agent-tools' },
            { title: 'Memory', href: 'https://memory-api.viasocket.com/guide.md' },
        ],
    },
    {
        title: 'MCP',
        pages: [
            { title: 'Your product as an MCP server', path: 'skill/mcp' },
            { title: "Your users' MCP servers", path: 'skill/mcp-users' },
            { title: 'The code tool', path: 'skill/mcp-code-tool' },
        ],
    },
    {
        title: 'Login and organizations',
        pages: [{ title: 'Login, users and organizations', path: 'skill/login-and-orgs' }],
    },
    {
        title: 'Reference',
        pages: [
            { title: 'Apps API', path: 'apps-api' },
            { title: 'Workspace API', path: 'workspace-api' },
            { title: 'Built-in actions', path: 'skill/built-in-actions' },
            { title: 'Built-in utilities', path: 'viasocket-utilities' },
            { title: 'Your developer token', path: 'skill/agent-access' },
        ],
    },
    {
        title: 'Build an app on viaSocket',
        pages: [{ title: 'Plugs', path: 'skill/plugs' }],
    },
    {
        title: 'Help',
        pages: [{ title: 'When a call fails', path: 'skill/feedback' }],
    },
    {
        title: 'For AI agents',
        pages: [
            { title: 'The skill', path: 'skill' },
            { title: 'How agents work', path: 'skill/working' },
            { title: 'Progress events', path: 'skill/journey' },
            { title: 'The install file', path: 'skill-install' },
        ],
    },
];

export const docHref = (path) => (path ? `/docs/${path}` : '/docs');

/** The page before and after this path, in sidebar order (pages that open elsewhere are skipped). */
export function docNeighbours(path) {
    const flat = DOCS_NAV.flatMap((g) => g.pages).filter((p) => p.path !== undefined);
    const i = flat.findIndex((p) => p.path === path);
    return { prev: i > 0 ? flat[i - 1] : null, next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : null };
}

/** The sidebar section a path belongs to; app and action pages (/docs/<app>, /docs/<app>/<event>) fall under Integrations. */
export function docSection(path) {
    const group = DOCS_NAV.find((g) => g.pages.some((p) => p.path === path));
    return group ? group.title : 'Integrations';
}
