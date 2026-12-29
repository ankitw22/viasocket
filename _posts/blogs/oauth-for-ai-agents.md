---
title: "How to Handle OAuth for an AI Agent Acting on a User's Apps"
description: "An AI agent acting on a user's apps needs managed OAuth that stores credentials per user and scopes every action to the right tokens. This guide covers the correct architecture, implementation steps with viaSocket, and how to handle re-authorisation when tokens expire."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guides"
draft: false
---

An AI agent acting on a user's apps needs a managed OAuth layer that stores the user's credentials, scopes every action to that user's tokens, and never mixes one user's credentials with another's. viaSocket's managed auth and agent tools handle this across 3,000+ apps, so your agent gets ready tools and you don't implement OAuth per app.

## Why OAuth for AI agents is different from OAuth for humans

When a human authorises an OAuth flow, they are present in the browser and can complete a redirect. An AI agent runs server-side and cannot complete a browser-based OAuth flow on its own. The agent needs the user to authorise access upfront, with credentials stored and retrievable so the agent can act on the user's behalf later, potentially long after the original authorisation.

This creates two distinct phases:

1. **Authorisation phase** — the user (a human) connects their apps through a UI. This is a standard OAuth flow that must happen in a browser.
2. **Action phase** — the agent acts on the user's behalf using the stored credentials. This is a server-side API call, no browser involved.

Conflating these two phases is the most common architecture mistake in agent OAuth implementations. The agent cannot do phase 1. A managed OAuth layer handles phase 1 for you, so your agent only needs to handle phase 2.

## The right architecture for agent OAuth

The correct pattern has four components:

1. **Your backend** — knows which user is signed in and sends them to connect
2. **A connect UI in your product** — lets the user authorise their apps before the agent runs (phase 1)
3. **Stored credentials** — managed by the OAuth layer, scoped to the user who connected them
4. **Your agent's action calls** — server-side requests made with the ID saved for that user's account (phase 2)

The agent never touches credentials directly. Your server picks the user's saved `script_id`, and the managed layer uses the login behind it.

## Setting up user authorisation with viaSocket

Before your agent can act on a user's apps, the user connects those apps. You add a Connect button to your product, and viaSocket's hosted page handles each OAuth flow.

Set up the client on your backend:

```js
import { ViaSocket } from 'viasocket-apps' // server only

const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})
```

Then send the user to connect:

```js
app.get('/connect/:app', requireLogin, async (req, res) => {
  const { url } = await viasocket.user(req.user.id).connectLink(req.params.app, {
    returnTo: 'https://your-app.com/connect/done'
  })
  res.redirect(url)
})
```

The link works once, for 15 minutes. When the user comes back, check that the account is theirs, enable the app, and save both IDs:

```js
app.get('/connect/done', requireLogin, async (req, res) => {
  const { app: slug, auth_id: authId, error, status } = req.query
  if (error || status === 'cancelled') return res.redirect('/settings')

  // Check that this account belongs to the signed-in user
  const user = viasocket.user(req.user.id)
  const mine = (await user.listConnections()).some((c) => c.id === authId)
  if (!mine) return res.sendStatus(400)

  // Enable the app once per account, then keep its script_id
  const saved = await db.findConnection(req.user.id, authId)
  const scriptId = saved?.scriptId ?? (await user.enable(slug, authId)).scriptId
  await db.saveConnection(req.user.id, slug, { authId, scriptId })
  res.redirect('/settings')
})
```

Take `req.user.id` from your own session. The embed secret stays on your server.

## How the agent executes actions

Once the user has connected Gmail, your server looks up the `script_id` saved for that user and runs the action:

```js
async function agentSendEmail(session, { to, subject, body }) {
  // The user comes from your session, never from the model
  const { scriptId } = await db.getConnection(session.userId, 'gmail')

  return viasocket.runAction(scriptId, 'Send_Email', {
    to,
    subject,
    messageBody: body
  }, { version: 'v57' })
}
```

The `script_id` belongs to one user's Gmail account, so it decides whose mailbox sends the email. The agent never sees it, and never sees the OAuth token.

If you use an agent framework, you don't have to write this wrapper. [Agent tools](/documentation/agent-tools) turn the user's connected apps into tools, with the inputs already described for the model:

```js
import { viasocketTools } from 'viasocket-apps/ai-sdk'

const tools = await viasocketTools(viasocket, {
  user: session.userId,
  apps: ['gmail', 'slack'],
  actions: { gmail: ['Send_Email'], slack: ['Send_Message'] }
})
```

This pattern scales to any of the 3,000+ apps in the catalog. The same code structure works whether the agent is sending an email, creating a Notion page, updating a HubSpot contact, or posting to Slack.

## Scoping agent permissions correctly

An AI agent acting on a user's apps should only have access to the apps that user has explicitly connected, and only the actions appropriate for your agent's scope. Three things matter here.

**Per-user scoping.** The `script_id` in the call is the isolation boundary. It runs one user's account, and anyone who holds it can run that app with no other check. Look it up by the signed-in user, keep it on your server, and never accept it or a user ID from the model. A routing bug here is a security incident.

**Action scoping.** Name the actions the agent may use. If you leave the list out for an app, all of that app's published actions become tools. To have viaSocket block everything else as well, connect the account with [a limit](/documentation/connect/limit):

```js
const { url } = await viasocket.user(userId).connectLink('slack', {
  returnTo: 'https://your-app.com/connect/done',
  actions: ['row1jrbor'], // Send Message
  limitToActions: true,
  fixedFields: ['destination.channel_id'] // the user picks one channel
})
```

The user sees the limit before signing in, and viaSocket applies it on every run. A limited connection runs actions only, so it can't listen to events or run automations.

**Connection status.** Before your agent attempts an action, check that the user has connected the app and that the login still works:

```js
const { authId } = (await db.getConnection(userId, 'gmail')) ?? {}
const accounts = await viasocket.user(userId).listConnections()
const gmail = accounts.find((c) => c.id === authId)

if (!gmail) return 'Gmail is not connected. Ask the user to connect it in settings.'
if (gmail.isExpired) return 'The Gmail login expired. Ask the user to reconnect it.'
```

This prevents your agent from attempting actions on unconnected apps and gives you a clean path to prompt the user to connect what is needed. The same read-only, least-privilege approach applies to [connecting an agent to CleverTap safely](/blogs/clevertap-mcp-options-guide).

## Handling re-authorisation

viaSocket refreshes tokens for you, but a login can still expire or be revoked. When that happens, ask the user to reconnect rather than retrying.

You can find out in two ways. viaSocket can send your server a signed [expiry alert](/documentation/connect/alerts), sent once with no retry. You can also check `isExpired` in `listConnections()`, which is worth doing because not every expiry sends an alert.

To reconnect, create a new connect link with the same `authId`. The account keeps its ID, so your saved `script_id` still works. The agent cannot do this step for the user, because the sign-in happens in a browser.

## Multi-agent and multi-tenant patterns

If your product runs agents for multiple users simultaneously, each agent action must use the `script_id` saved for the user it is acting on. There is no shared credential pool. Two users who have both connected Slack have separate logins and separate `script_id`s.

In an agentic product with multiple agent types (a scheduling agent, a communications agent, a data agent), all agents acting for the same user can use that user's connections. Give each agent its own list of actions, so the scheduling agent can't send email.

## viaSocket's agent tools

viaSocket's [agent tools](/documentation/agent-tools) are built for this case. Name the user, the apps, and the actions, and the package builds tools for your framework. Each tool runs on that user's own account. If you need something the catalog doesn't have, you can [call any endpoint](/documentation/actions/any-endpoint) of the app through the same connection.

Builders comparing MCP servers for this setup can read [how managed OAuth works for AI agent builders](/blogs/viasocket-mcp-vs-zapier-mcp) in the viaSocket MCP vs Zapier MCP comparison.

This is distinct from viaSocket's [white-label MCP server](/mcp/saas), which lets your users reach your product from their own AI client (Claude, Cursor). Agent tools are for your own agent acting in your users' other apps. Both can be used in the same product.

Adding managed OAuth for the third-party apps an agent will call is covered in [How to Handle OAuth for an AI Agent Acting on a User's Apps](/blogs/how-to-add-managed-oauth-for-third-party-apps).

How [OAuth for AI agents](/blogs/merge-alternative) compares with Merge Agent Handler is covered in the alternatives guide.

How that tool-calling layer compares with Nango and other API auth platforms is covered in [OAuth for AI agents](/blogs/nango-alternative).

How viaSocket compares with Composio for that tool-calling setup is in [OAuth for AI agents](/blogs/composio-alternative).

Which integration platform supports the most apps for this setup is covered in [how OAuth works for AI agents](/blogs/integration-platform-most-apps-for-ai-agents).

## FAQ

### Can my AI agent complete the OAuth flow on behalf of the user?

No. OAuth authorisation flows are browser-based and require user interaction. Your agent cannot complete them. The user must connect their apps through a UI before the agent can act on those apps. Build a connect-your-apps step into your product's onboarding or settings.

### What if the user has not connected an app the agent needs?

Check connection status before the agent attempts an action. If the app is not connected, surface a prompt asking the user to connect it. Do not attempt the action without a valid connection.

### How do I prevent one user's agent from accessing another user's apps?

Take the user from your server's session, never from the model. Store each `script_id` against the user who connected the account, look it up by that user, and keep it on your server. Before you save a new connection, check that its `auth_id` is in that user's own list. viaSocket keeps each user's connections separate, but it runs whichever `script_id` you send, so the lookup is your responsibility. How that per-user isolation fits into production tool-calling is covered in [OAuth for AI agents](/blogs/tool-calling-infrastructure-for-ai-agents).

### Does this work with LLM tool-calling frameworks like LangChain or LlamaIndex?

Yes. The Node.js package builds tools for LangChain, the Vercel AI SDK, Mastra, and the OpenAI Agents SDK. The Python package covers LangChain, CrewAI, LlamaIndex, Google ADK, the OpenAI Agents SDK, Haystack, and Pydantic AI. For anything else, wrap `runAction` in a tool of your own.

### Does viaSocket's managed auth work for agents running on behalf of a user without the user being present?

Yes. Once the user has authorised their apps, the stored credentials are available for your agent to use in background tasks, scheduled runs, or triggered workflows. The user does not need to be active in a session for the agent to act.
