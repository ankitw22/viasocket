---
title: "How to Add Managed OAuth for Third-Party Apps to Your Product"
description: "Learn how to add managed OAuth for third-party apps to your SaaS product using viaSocket's managed auth layer: SDK setup, connect links, per-user script IDs, and action execution across 3,000+ apps."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guides"
draft: false
---

You add managed OAuth for third-party apps by sending each user from your backend to a hosted connect page, then running actions with the ID you get back for that user's account. The managed layer handles the OAuth flow, token storage, and refresh. viaSocket's managed auth layer covers 3,000+ apps with this model, so your team never builds or maintains individual OAuth clients.

## What "managed OAuth" actually means

Managed OAuth means a third-party service owns the OAuth infrastructure while your product owns the user experience. You do not have to register OAuth apps with each provider, implement authorization code flows, store refresh tokens, or handle provider-specific token expiry behaviour. The managed layer does all of that. Your code contributes one thing: a stable identifier for each of your users so the managed layer can scope credentials correctly.

This is distinct from Auth0, Clerk, or similar identity tools. Those handle how your users log in to your product. Managed OAuth for third-party apps handles how your users' accounts at Slack, HubSpot, Salesforce, Notion, Stripe, and thousands of other services connect to your product after they are already logged in.

## Why building OAuth yourself is the wrong default

Most teams discover the cost of DIY OAuth integration after the first three or four connectors. The initial implementation is tractable. The maintenance burden is not.

Each OAuth provider has different token lifetimes, refresh behaviour, and scope models. Google tokens expire in one hour and can be revoked silently. Slack tokens last indefinitely but can be invalidated by workspace admins. Each provider's error codes for expired or revoked tokens are different. In a multi-tenant product, you also need per-user credential isolation: User A's Slack token must never be retrievable in a request scoped to User B.

Building that yourself requires encrypted token storage, per-user keying, per-provider refresh logic, re-authentication prompts when tokens are revoked, and ongoing updates each time a provider changes its OAuth endpoints or scope requirements. A managed OAuth layer moves all of this off your roadmap.

## The four steps to add managed OAuth with viaSocket

All four steps run on your server. The SDK signs its own requests with your embed secret, so you don't write any token code for this flow.

### Step 1: Install the SDK

    npm install viasocket-apps

The SDK is MIT-licensed, has zero dependencies, and supports Node 20+, Bun, Deno, and edge runtimes.

### Step 2: Set up the client on your server

```js
import { ViaSocket } from 'viasocket-apps' // server only

const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})
```

Three things to get right here:

- `VIASOCKET_EMBED_SECRET` is a signing key. Keep it in an environment variable and never send it to the browser.
- The ID you pass to `viasocket.user(...)` is your stable ID for that person. Use your internal user ID. Do not use email addresses, which can change.
- Take that ID from the signed-in session on your server, never from the request body.

### Step 3: Send the user to connect, and save what comes back

```js
app.get('/connect/:app', requireLogin, async (req, res) => {
  const { url } = await viasocket.user(req.user.id).connectLink(req.params.app, {
    returnTo: 'https://your-app.com/connect/done'
  })
  res.redirect(url)
})
```

The link works once, for 15 minutes. The user signs in to the app on viaSocket's hosted page and returns to your `returnTo` address:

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

You now hold two IDs for this user. `auth_id` names the account they connected. `script_id` runs actions on that account.

### Step 4: Run actions on the connected account

```js
// Your own table: the script_id you saved for this user's Slack
const { scriptId } = await db.getConnection(userId, 'slack')

await viasocket.runAction(scriptId, 'Send_Message', {
  destination: { messageto: 'channel', channel_id: ['general'] },
  markdown_content: 'Your export is ready.'
}, { version: 'v110' })
```

The app's page in the [docs](/documentation/actions) lists each action's key, version, and inputs.

**Treat every `script_id` like a password.** Each user has their own `script_id` for each account they connect. It decides whose account the action runs on, and anyone who holds it can run that app as that user, with no other check. Store it in your database next to the user, use it only on your server, and never put one shared `script_id` in an environment variable.

## What viaSocket handles after setup

Once a user connects an app through the flow above, viaSocket manages:

- Token storage and encryption at rest
- Refresh token rotation on expiry
- Provider-specific OAuth edge cases
- An alert to your server when a login expires, so you can ask the user to reconnect

The same pattern works across all 3,000+ supported apps. You do not write any provider-specific code.

## How this compares to building it yourself

The managed OAuth approach trades implementation control for speed and maintenance relief. A few tradeoffs to understand before choosing it:

**Vendor dependency.** Your credential storage is on viaSocket's infrastructure. Evaluate the security posture (SOC 2 Type II, ISO 27001:2022, AES-256 at rest, TLS 1.2+ in transit) and the SLA (99.9% uptime) before committing for production workloads.

**App coverage vs. custom connectors.** 3,000+ apps covers the long tail for most SaaS products. For apps not in the catalog, viaSocket provides a Plug Builder path to add custom connectors without rebuilding the auth infrastructure.

**Pricing model.** viaSocket charges per tool call. Each action, automation step, and delivered trigger event counts as one. Users and connected accounts are not billed. Every plan includes 100,000 calls a month: Starter is $0, Pro is $19, and Business is $99. After that, 1,000 calls cost $0.25 on Starter and Pro and $0.15 on Business, paid first from the plan's monthly Pass. Starter pauses when its free calls and $2 Pass run out. See [pricing](/pricing), checked 29 December 2026.

**Alternatives.** Nango, Pipedream Connect, Paragon, and Merge take similar approaches with different catalog sizes, pricing structures, and target audiences. The architecture pattern (requests signed on your backend, managed token storage, per-user scoping) is consistent across all of them. The differentiators are app coverage, pricing transparency, embed options, and AI agent support.

## Multi-tenant credential isolation

Two values keep your users apart.

**Your user ID scopes the setup calls.** When you call `viasocket.user(userId)` to create a connect link or list accounts, viaSocket works only with that user's connections.

**The `script_id` scopes each action.** An action call carries no user ID. The `script_id` alone decides whose account is used, so viaSocket can't tell that your code picked the wrong one.

That leaves three jobs for your backend:

- Take the user from the server session, never from the browser or from an AI model.
- When a user returns from connecting, check that the `auth_id` is in their own list before you save it, as in Step 3.
- Look up the `script_id` by the signed-in user each time, and keep it off the client and out of logs.

You can narrow access further. With [a limited connection](/documentation/connect/limit), the user allows only the actions you name, or one Slack channel or one sheet, and viaSocket enforces it on every run. A limited connection runs actions only, so use a normal one for triggers and automations.

## Security checklist before going to production

- `embed_secret` is in an environment variable, not in source code
- `embed_secret` is used on your server only, never in browser code
- Each `script_id` is stored in your database against one user, and never reaches the browser or logs
- The `auth_id` that comes back from connecting is checked against the signed-in user's own accounts
- The user ID you pass to viaSocket maps one-to-one to your user records and never changes
- Your alert address is saved, so you hear when a login expires
- No OAuth tokens are cached in your own database (let viaSocket own storage)

## FAQ

### Do I need to register OAuth apps with each provider?

No. With managed OAuth, viaSocket maintains the OAuth app registrations with each provider. Your users authorise through those registrations. You do not need any provider's developer console for the apps in the catalog.

With the shared registration, the consent screen shows viaSocket's name. If you want yours there, add [your own OAuth app](/documentation/connect/own-oauth-app). This works for apps that use OAuth 2.0.

### What happens when a user's token expires?

viaSocket refreshes tokens automatically. If a login still expires or is revoked, the user has to sign in again. You can find out in two ways:

- viaSocket sends a signed [expiry alert](/documentation/connect/alerts) to your server. It is sent once, with no retry.
- `listConnections()` returns `isExpired` for each account. Check it when you show your settings page, because not every expiry sends an alert.

To reconnect, create a connect link with the same `authId`. The account keeps its ID, so the `script_id` you saved keeps working.

### Can I add apps that are not in the 3,000+ catalog?

Yes. viaSocket's Plug Builder lets you define a custom connector for any app with an API. The custom connector uses the same managed OAuth infrastructure as the built-in catalog, so you do not rebuild token storage or refresh logic.

### Is this the same as using Auth0 or Clerk for OAuth?

No. Auth0, Clerk, and similar tools handle how your users authenticate to your product (login). Managed OAuth for third-party apps handles how your users' accounts at external services (Slack, HubSpot, Stripe) connect to your product after login. They solve different problems and are typically used together.

### How do I handle a user who wants to connect multiple accounts from the same app?

Send them through connect again. Each account they add, for example two Slack workspaces, gets its own `auth_id` and its own `script_id`. Save both sets, show the user the account label, and run the action with the `script_id` of the account they chose.
