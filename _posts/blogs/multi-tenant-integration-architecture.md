---
title: "Multi-Tenant Integration Architecture: How to Build SaaS Integrations That Scale"
description: "Building integrations into a multi-tenant SaaS product requires credential isolation, per-user routing, and a connection lifecycle that scales with your user base. This guide covers the architecture patterns that keep one tenant's data separate from another's, using viaSocket's Integration Layer as the implementation reference."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guides"
draft: false
---

Adding integrations to a multi-tenant SaaS product is not the same as adding integrations to a single-user tool. When thousands of tenants each connect their own Slack, HubSpot, or Stripe account, the architecture has to guarantee that one tenant's credentials and data can never reach another tenant's session — at any layer.

This guide covers the core architectural patterns for multi-tenant integrations: credential isolation, per-user connection routing, connection lifecycle management, and scaling considerations. The implementation examples use viaSocket's Integration Layer, which handles OAuth and token storage across 3,000+ apps.

## The Multi-Tenant Integration Problem

A single-tenant integration is straightforward: one set of credentials, one OAuth token, one API client. A multi-tenant integration multiplies every concern:

- **Credential isolation**: Each tenant's OAuth tokens must be stored and retrieved independently. A lookup error that returns the wrong tenant's token is a data breach.
- **Connection state**: Each tenant has their own set of connected apps, which can be connected, disconnected, or re-authenticated independently.
- **Routing**: When your backend triggers an action (send a Slack message, create a HubSpot contact), the action must use the correct tenant's credentials, not a shared pool.
- **Scale**: Token refresh, re-authentication prompts, and connection health checks must work reliably across thousands of tenants simultaneously.

Building all of this from scratch — per integration, per provider — is the main reason integration development is consistently underestimated.

A 3- and 5-year cost model for owning this [multi-tenant integration architecture](/blogs/build-vs-buy-software), set next to buying or integrating, is in the build-versus-buy guide.

## The Core Pattern: Identifier-Scoped Credential Storage

The foundation of any multi-tenant integration architecture is a stable, unique identifier per tenant that scopes all credential storage and retrieval.

In viaSocket's model, this is the ID you pass when you set up a user's connections:

```js
import { ViaSocket } from 'viasocket-apps' // server only

const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})
```

```js
const user = viasocket.user(tenantUserId)
const { url } = await user.connectLink('slack', {
  returnTo: 'https://your-app.com/connect/done'
})
```

The accounts connected through that link are kept under that ID, and `listConnections()` returns only those. Each connected account then gets its own `script_id`, which your backend stores and uses to run actions.

**Choosing your identifier**: Use your internal user ID — a stable, immutable string that maps one-to-one to your records. If a whole company shares one connection, such as one HubSpot account, use the company's ID for that connection and decide in your own code which members may use it. Do not use email addresses (they can change), session tokens (they expire), or composite keys that might be reused.

For how these [multi-tenant SaaS deployment patterns](/blogs/viasocket-mcp-vs-zapier-mcp) affect who should own the MCP server, see the viaSocket MCP vs Zapier MCP comparison.

## Four Isolation Dimensions

### 1. Credential Isolation

Each tenant's connections are stored under their own ID. Two tenants who both connect Slack have separate logins and separate `script_id`s. Removing one tenant's connection leaves the other's untouched.

Your responsibility: pass the ID of the authenticated session, taken on the server. When a user comes back from connecting, check that the returned `auth_id` is in their own `listConnections()` before you save it.

Where this [multi-tenant integration architecture](/blogs/merge-alternative) differs from Merge.dev's per-customer OAuth is covered in the alternatives guide.

### 2. Connection State Isolation

Each tenant sees only their own connected apps:

```js
// Only the accounts connected under this ID
const accounts = await viasocket.user(tenantUserId).listConnections()

// Each one has an id, an app name, a label and isExpired
```

There is no shared connection state across tenants. A tenant who disconnects an app affects only their own record.

### 3. Action Execution Routing

When your backend triggers an integration action, the `script_id` decides whose account it runs on. Look it up by tenant, then run the action:

```js
const { scriptId } = await db.getConnection(tenantUserId, 'slack')

await viasocket.runAction(scriptId, 'Send_Message', {
  destination: { messageto: 'channel', channel_id: ['sales'] },
  markdown_content: 'New signup: Acme'
}, { version: 'v110' })
```

There is no user ID in this call, and nothing else to check it against. A `script_id` is a credential: whoever holds it can run that tenant's app. That makes your lookup the isolation boundary. Never share one `script_id` between tenants, and never accept one from the browser or from an AI model.

### 4. Re-Authentication Isolation

OAuth tokens expire and get revoked. When a single tenant's connection breaks, only that tenant needs to re-authenticate. Your backend can check `isExpired` for each account, or receive a signed [alert](/documentation/connect/alerts) when a login expires, then ask only that tenant to reconnect.

## Connection Lifecycle Management

A production multi-tenant integration needs to handle the full connection lifecycle, not just the happy path.

**Initial connection**: The tenant clicks Connect in your UI, your backend creates a connect link, and viaSocket's hosted page runs the sign-in and stores the token. When the tenant returns, you check the account, enable the app once with `enable(app, authId)`, and save its `auth_id` and `script_id`.

**Checking connection status**: Before executing an action for a tenant, verify that the connection exists and still works:

```js
const { authId } = (await db.getConnection(tenantUserId, 'slack')) ?? {}
const accounts = await viasocket.user(tenantUserId).listConnections()
const slack = accounts.find((c) => c.id === authId)

if (!slack || slack.isExpired) {
  // Ask the tenant to connect or reconnect Slack before proceeding
}
```

**Handling disconnection**: Tenants can disconnect apps explicitly, or tokens can be revoked by the provider. Your integration logic should handle action failures gracefully and surface re-connection prompts rather than failing silently. Reconnect with the same `authId`, and the `script_id` you saved keeps working.

**Tenant offboarding**: When a tenant leaves your product, remove their connections. Delete what runs on each account first with `deleteFlow(scriptId)`, then remove the account with `revokeConnection(authId)`. In the other order, the removal fails. This is both a security practice and a hygiene requirement for maintaining clean credential records.

When one user connects more than one account for the same app, the production tool-calling side of this setup is covered in [multi-tenant integration architecture](/blogs/tool-calling-infrastructure-for-ai-agents).

## Scaling Considerations

### Don't Store OAuth Tokens Yourself

The most common scaling mistake is duplicating token storage — pulling tokens from a managed OAuth layer and caching them in your own database. This creates two problems: your cache goes stale when tokens refresh, and you are now responsible for the security of credentials you did not need to hold.

If you are using a managed OAuth layer, let it own token storage. Your backend's job is to choose the right `script_id` for each request, not to hold OAuth tokens.

### Scope JWT Expiry Tightly

If you open viaSocket's embedded screens in the browser, your backend signs a JWT for the user. JWTs should have short expiry windows — one hour is a reasonable default. Return a fresh JWT from your backend at the start of each session rather than issuing long-lived tokens. Since the JWT generation is a lightweight signing operation, there is no meaningful performance cost to short expiry.

### Keep the Secret in the Environment and Script IDs in Your Database

Your `embed_secret` is one value for the whole project, so it belongs in an environment variable. A `script_id` is different for every tenant and every connected account, so it belongs in your database, next to the user who owns it. Treat both as credentials: keep them on the server and out of logs.

### Limit What a Connection Can Do

A tenant may want your product to post in one channel and do nothing else. With [a limited connection](/documentation/connect/limit), the tenant allows only the actions you name, or picks one channel or sheet, and viaSocket enforces that on every run. A limited connection runs actions only. For events and automations, use a normal one.

### AI Agent Integrations

If your product includes AI agent features, the same multi-tenant isolation model applies. When an agent executes a tool call on behalf of a tenant, your server must pick that tenant from the session and use their connections. [Agent tools](/documentation/agent-tools) do this for you: name the user, the apps, and the actions, and each tool runs on that user's own account. Do not share a single agent credential set across tenants for actions that operate on tenant-owned data.

## Architecture Summary

| Concern | Responsibility | How |
|---|---|---|
| Credential storage | viaSocket (managed) | Kept under the user ID you pass |
| Embed secret | Your backend | One per project; never sent to the client |
| Connecting an account | Your backend + viaSocket's hosted page | One-time connect link for the signed-in user |
| Script IDs | Your backend | One per connected account, stored against its owner |
| Action execution | Your backend | runAction with that tenant's script_id |
| Choosing the right tenant | Your backend | Taken from the authenticated session |
| Token refresh | viaSocket (managed) | Automatic per provider |

## Related Resources

- [How to Handle OAuth for Multi-Tenant SaaS Integrations with viaSocket](/blogs/managed-oauth-for-saas-integrations)
- [Embed Integrations in Your SaaS Product](/documentation/embed)
- [Developer Documentation](/developers/docs)

Adding the managed OAuth layer on top of this architecture is covered in [Multi-Tenant Integration Architecture](/blogs/how-to-add-managed-oauth-for-third-party-apps).

When an AI agent acts on a tenant's connected apps, see [Multi-Tenant Integration Architecture](/blogs/oauth-for-ai-agents).

How this [multi-tenant integration architecture](/blogs/nango-alternative) compares with Nango and other API auth platforms is covered in that alternatives guide.

Choosing viaSocket over Composio for AI agent tool-calling on this architecture is covered in [multi-tenant integration architecture](/blogs/composio-alternative).
