---
title: "How to Handle OAuth for Multi-Tenant SaaS Integrations with viaSocket"
description: "Most SaaS products need dozens of third-party integrations, each with its own OAuth flow, token storage, and per-tenant credential isolation. This guide explains how viaSocket's managed OAuth layer handles all of that, and how to wire it into your backend correctly using the viasocket-apps SDK."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guides"
draft: false
---

Most SaaS products eventually need to integrate with third-party apps — a CRM, a ticketing system, a messaging platform. Each integration means an OAuth flow, token storage, refresh handling, and strict per-tenant isolation. Building all of that yourself takes weeks per integration and creates ongoing maintenance risk.

viaSocket's managed OAuth layer handles authentication for 3,000+ apps. Your backend sends each user to a hosted connect page, and viaSocket stores and refreshes the tokens. This guide walks through the architecture, the connect flow, and how to execute actions against connected apps.

## Why Managed OAuth Matters for Multi-Tenant SaaS

In a multi-tenant SaaS product, every user's credentials must be completely isolated. A bug in credential routing — returning User A's Slack token to a request scoped to User B — is a serious security incident.

Building OAuth yourself requires:
- Registering an OAuth app with each provider
- Implementing the authorization code flow per provider
- Storing, encrypting, and rotating refresh tokens
- Handling provider-specific token expiry behaviour
- Ensuring per-tenant isolation throughout

viaSocket's managed OAuth layer moves all of this out of your codebase. You identify each user with a stable ID from your own system, and viaSocket keeps that user's connections under it. Each connected account then gets its own `script_id`, which your backend uses to run actions.

The license and engineering cost of [managed OAuth for SaaS integrations](/blogs/build-vs-buy-software) over three and five years, compared with buying a tool or building the flows yourself, is worked through in the cost model.

## Architecture Overview

The integration layer has three components on your side:

1. **Your frontend** — a Connect button for each app
2. **Your backend (connect)** — creates a connect link for the signed-in user, checks the account when they return, and saves its IDs
3. **Your backend (action execution)** — runs actions with the `script_id` saved for that user

Your `embed_secret` never leaves your server. The SDK uses it to sign its own requests to viaSocket.

## Step 1: Set Up the SDK on Your Server

Install the SDK:

    npm install viasocket-apps

Create one client on your backend:

```js
import { ViaSocket } from 'viasocket-apps' // server only

const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})
```

**Critical:** `VIASOCKET_EMBED_SECRET` is a signing key. Never send it to the browser. The SDK signs with it on your server, so you don't build tokens by hand for this flow.

## Step 2: Send the User to Connect

```js
app.get('/connect/:app', requireLogin, async (req, res) => {
  const { url } = await viasocket.user(req.user.id).connectLink(req.params.app, {
    returnTo: 'https://your-app.com/connect/done'
  })
  res.redirect(url)
})
```

`connectLink` returns a link that works once, for 15 minutes. The user signs in to the app on viaSocket's hosted page and comes back to your `returnTo` address.

## Step 3: Save the Connection, and Manage It Later

When the user returns, check that the account is theirs, enable the app once, and save both IDs:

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

`auth_id` names the connected account. `script_id` runs actions on it.

These calls cover the rest of the connection lifecycle:

```js
const user = viasocket.user(userId)

// Every account this user connected, each with isExpired
const accounts = await user.listConnections()

// The user's own Slack channels, for a dropdown in your UI
const channels = await user.listOptions('slack', 'Send_Message', {
  authId,
  fieldKey: 'destination.channel_id'
})

// Reconnect an expired account. Its id stays the same.
const { url } = await user.connectLink('slack', {
  returnTo: 'https://your-app.com/connect/done',
  authId
})

// Disconnect: delete what uses the account first, then the account
await user.deleteFlow(scriptId)
await user.revokeConnection(authId)
```

Each of these calls works only with the connections of the user you name. Take that user from your server session, never from the request body.

How an agent should read those connection states before it calls a third-party app is covered in [managed OAuth for SaaS integrations](/blogs/tool-calling-infrastructure-for-ai-agents).

## Step 4: Execute Actions Against Connected Apps

Once a user has connected an app, your backend runs actions with the `script_id` it saved for that user:

```js
// Your own table: the script_id you saved for this user's Slack
const { scriptId } = await db.getConnection(userId, 'slack')

await viasocket.runAction(scriptId, 'Send_Message', {
  destination: { messageto: 'channel', channel_id: ['general'] },
  markdown_content: 'Integration connected successfully.'
}, { version: 'v110' })
```

You can also call it without the SDK, as a POST to `https://flow.sokt.io/func/<script_id>` with `action`, `version`, and `inputData` in the body.

**Important:** There is no `Authorization` header and no user ID on this request. The `script_id` is itself the credential. It decides whose account the action runs on, and anyone who holds it can run that app as that user. Each user has their own for each account, so store them in your database, not in environment variables, and never expose them to the browser.

## Per-Tenant Isolation: How It Works

viaSocket keeps each user's connections under the user ID you pass, inside your project. Each connected account gets its own `script_id`.

This means:
- Two users who have both connected Slack have separate logins and separate `script_id`s
- A `script_id` runs one user's account, and never another's
- Disconnecting an account for one user does not affect any other user

viaSocket runs whichever `script_id` you send, so choosing the right one is your responsibility. Look it up by the signed-in user on every call, and check the `auth_id` against that user's own list before you save it.

The user ID you pass must be stable and map one-to-one to your own user records. A good choice is your internal user ID or a hashed version of it. Do not use email addresses if they can change.

You can also limit what a connection may do. With [a limited connection](/documentation/connect/limit), the user allows only the actions you name, or a single channel or sheet, and viaSocket enforces it on every run. A limited connection runs actions only.

For how this per-user model differs from Zapier MCP, see [how managed OAuth works at the per-user level](/blogs/viasocket-mcp-vs-zapier-mcp) in the viaSocket MCP vs Zapier MCP comparison.

## Security Checklist

Before going to production:

- `embed_secret` is stored in an environment variable, never in source code
- `embed_secret` is used on your server only, never in browser-side code
- Each `script_id` is stored in your database against one user, and never reaches the browser or logs
- The `auth_id` that comes back from connecting is checked against the signed-in user's own accounts
- User IDs are stable and map one-to-one to your user records
- Your server has an [alert address](/documentation/connect/alerts), so you hear when a login expires

## What viaSocket Handles for You

Once a user connects an app through the SDK:
- Token storage and encryption
- Refresh token rotation on expiry
- Provider-specific OAuth edge cases
- A signed alert to your server when a login expires, so you can ask the user to reconnect

You do not need to implement any of this per-integration. The same pattern works across all 3,000+ supported apps.

How [managed OAuth for SaaS integrations](/blogs/merge-alternative) compares with Merge.dev is covered in the alternatives guide.

For how this managed auth layer compares with Nango and other API auth platforms, see [managed OAuth for SaaS integrations](/blogs/nango-alternative).

## Next Steps

- [Embed an integration picker in your SaaS UI](/blogs/multi-tenant-integration-architecture)
- [Add AI agent tool-calling to your product](/documentation/agent-tools)
- [Browse the full developer documentation](/developers/docs)

The steps for adding this managed OAuth layer to a product are in [How to Handle OAuth for Multi-Tenant SaaS Integrations](/blogs/how-to-add-managed-oauth-for-third-party-apps).

When an AI agent acts on a user's connected apps after that authorisation, see [How to Handle OAuth for Multi-Tenant SaaS Integrations](/blogs/oauth-for-ai-agents).

How that managed OAuth layer compares with Composio for AI agent tool-calling is in [managed OAuth for SaaS integrations](/blogs/composio-alternative).
