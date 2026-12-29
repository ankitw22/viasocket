---
title: "Tool-Calling Infrastructure for AI Agents That Use Third-Party Apps"
description: "The right tool-calling infrastructure for AI agents that use third-party apps requires per-user OAuth, runtime action execution, and connection state management. Here is how to build it."
date: 2026-10-27
updated: 2026-12-29
author: Abhijeet Singh
category: "Developer Guides"
image: /blogs/tool-calling-infrastructure-for-ai-agents/cover.png
draft: false
---

The right tool-calling infrastructure for AI agents that use third-party apps requires three things working together: per-user OAuth isolation, runtime action execution, and connection state management. Most implementations get one of these right and leave the others as an exercise for the developer.

This guide explains the architecture, the common failure modes, and how to build it correctly — whether you use viaSocket's agent tools, roll your own on top of a managed auth layer, or use MCP.

## Why tool-calling infrastructure is harder than it looks

The typical agent tool-calling tutorial shows a single user authenticating once and an agent calling tools with those credentials. That works for a prototype. It breaks in production when:

- Multiple users each need their own connected accounts (Salesforce for Alice, Salesforce for Bob — different orgs, different tokens)
- A user's OAuth token expires mid-session and the agent silently fails instead of triggering reauthorisation
- Your agent runs server-side but the OAuth flow requires a browser redirect
- You add a second agent or a second app and the auth layer does not compose

These are not edge cases. They are the default state of any multi-tenant SaaS product with agent capabilities.

## The two-phase model

The correct architecture separates authorisation from action execution:

**Phase 1 — Authorisation (human in browser)**
The user connects their third-party app through a standard OAuth browser flow. This happens once per app, per user. The resulting token is stored securely, scoped to that user's account in your system.

**Phase 2 — Action execution (server-side agent)**
When the agent needs to act, it retrieves the stored token for the specific user whose session is active and calls the app API. The user is not in the loop. No browser redirect happens.

This separation is what makes agent tool-calling work in production. If your agent tries to initiate an OAuth flow at action-execution time, you have a broken user experience.

## Connection state management

Before executing any action, your agent must check whether the user has a valid connection for the target app. Three states matter:

**Connected** — token exists and is valid. Proceed with the action.

**Token expired** — token exists but needs refresh. A well-built [managed OAuth layer for SaaS integrations](/blogs/managed-oauth-for-saas-integrations) handles this automatically. Your agent should not need to implement refresh logic itself.

**Not connected** — the user has never authorised this app, or revoked access. The agent cannot proceed. Return a signal to the calling system that reauthorisation is required — do not attempt the action and report a silent failure.

Handling the not-connected state is where most implementations fall down. The agent either crashes, returns a confusing error, or worse, tries to proceed and leaks that the connection is missing through an opaque API error from the third-party app.

## Per-user OAuth isolation

Every user in your system needs their own isolated OAuth credentials. For a deep look at how this works for AI agents specifically, see [OAuth for AI agents](https://viasocket.com/blogs/oauth-for-ai-agents). The core requirements are:

- Token storage keyed by both user ID and app ID
- No shared service accounts across users (unless you have an explicit, documented reason)
- Reauthorisation scoped to the affected user, not system-wide
- Multi-account support: a user may have multiple connected accounts for the same app (two Gmail accounts, two Salesforce orgs)

This isolation is the foundation that makes multi-tenant agent tool-calling safe.

## Building with viaSocket agent tools

viaSocket's [agent tools](/documentation/agent-tools) implement this two-phase model. You add a Connect button to your product, users sign in to their apps on viaSocket's hosted page, and your agent acts through those connections across 3,000+ apps.

On your server, name the user, the apps, and the actions the agent may use:

```js
import { ViaSocket } from 'viasocket-apps' // server only
import { viasocketTools } from 'viasocket-apps/ai-sdk'

const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})

const tools = await viasocketTools(viasocket, {
  user: currentUser.id, // from your session, never from the model
  apps: ['slack', 'google-sheets'],
  actions: {
    slack: ['Send_Message'],
    'google-sheets': ['Add_New_Row_to_Sheet']
  }
})
```

Each tool runs on that user's own account, with its inputs already described for the model. This example uses the Vercel AI SDK. The Node.js package also covers LangChain, Mastra, and the OpenAI Agents SDK. The Python package covers LangChain, CrewAI, LlamaIndex, Google ADK, the OpenAI Agents SDK, Haystack, and Pydantic AI.

Name the actions. If you leave the list out for an app, all of its published actions become tools. For a limit that viaSocket enforces outside the model, connect the account with [limited access](/documentation/connect/limit): only the actions you name, or one Slack channel or one sheet. A limited connection runs actions only, not events or automations.

## Using MCP as an alternative

Model Context Protocol (MCP) is an open-source protocol for connecting AI applications to external data sources, tools, and workflows. An MCP server exposes tools to an MCP-compatible client (Claude, Cursor, a custom agent) through a defined transport layer. For the protocol fundamentals, see [What is Model Context Protocol (MCP)?](https://viasocket.com/blogs/what-is-model-context-protocol-mcp).

viaSocket can also host a [white-label MCP server](/mcp/saas) for your product. Use it when your users want to reach your product from Claude, ChatGPT, or Cursor. One URL serves all of them, and each signs in as themselves. Use agent tools when your own agent acts in your users' other apps.

## Multi-agent and multi-tenant patterns

As your agent architecture grows, two additional patterns matter. For a full treatment of the underlying infrastructure, see [multi-tenant integration architecture](/blogs/multi-tenant-integration-architecture).

**Multiple agents, same user.** Each agent should use the same user's connections. The connection is the user's, not the agent's. Do not issue separate OAuth grants per agent for the same user and app.

**One agent, multiple users.** The agent must look up the correct user's connection for each request. Never let one user's credentials bleed into another user's agent session. This is a security requirement, not an optimisation.

**Multiple agents, multiple users.** Both rules apply. Your connection store needs to be keyed by user ID (and optionally account ID for multi-account). Your agent dispatch layer needs to pass the correct user context to every tool call.

## Reauthorisation handling

When a connection is invalid or expired beyond automatic refresh, your system needs a reauthorisation path:

1. Your server learns that the login ended. The failed call says so, and viaSocket can also send a signed [expiry alert](/documentation/connect/alerts), once, with no retry
2. Agent returns a structured signal to the orchestration layer: status reauth_required, app, user_id
3. Your product sends the user a reauthorisation prompt (in-app notification, email, or next-session prompt)
4. User signs in again through the same Phase 1 flow. In viaSocket, reconnecting with the same account ID keeps everything you saved working
5. Agent resumes normal execution on the next request

Do not attempt to handle reauthorisation silently by retrying with degraded credentials. Always surface the failure clearly.

## Choosing your tool-calling infrastructure

| Approach | Best for | Managed auth | Multi-tenant | Embedded UI |
|---|---|---|---|---|
| viaSocket agent tools | SaaS products with agent features, 3,000+ app coverage | Yes | Yes | Yes |
| MCP (viaSocket white-label) | Your users reaching your product from their own AI apps | Yes, through your product's login | Yes | No |
| Composio | Single-agent prototypes, 1,660+ toolkits | Yes | No | No |
| Nango + custom | Open-source auth infra, build the tool layer yourself | Yes | Yes (build yourself) | No |
| Build from scratch | Full control, specific compliance requirements | Build yourself | Build yourself | Build yourself |

For a single app, the build-or-buy question often comes down to a [vendor MCP vs third-party connector for a marketing app](/blogs/clevertap-mcp-options-guide).

## FAQ

### What is the minimum viable tool-calling infrastructure for a production AI agent?

At minimum: per-user OAuth token storage with automatic refresh, a connection state check before every action execution, a reauthorisation signal when connections fail, and action execution isolated to the requesting user's credentials. Everything else — embedded UI, pre-built action libraries — is additive.

### Can I use viaSocket with any agent framework?

viaSocket has ready tools for LangChain, the Vercel AI SDK, Mastra, and the OpenAI Agents SDK in Node.js, and for LangChain, CrewAI, LlamaIndex, Google ADK, the OpenAI Agents SDK, Haystack, and Pydantic AI in Python. For any other framework, wrap the `runAction` call in a tool of your own.

### Do I need MCP to use viaSocket for AI agents?

No. When your own agent acts in your users' apps, agent tools are enough, and your agent doesn't need to speak MCP. Use the MCP server when your users want to reach your product from an AI app such as Claude or Cursor.

### How does per-user OAuth isolation prevent credential leakage?

Each user has their own login for each app, and the agent uses only the one that belongs to the active user, not a shared service account. The protection depends on your server choosing the right user. Take the user from the session, never from the model. In viaSocket, each connected account has a `script_id` that runs it with no other check, so keep it on your server and confirm that a connection belongs to the signed-in user before you use it. For a deeper treatment see [OAuth for AI agents](https://viasocket.com/blogs/oauth-for-ai-agents).

### What happens when a user revokes access from the third-party app's side?

The next action execution attempt will receive an authorisation error from the third-party API. A well-built managed auth layer surfaces this as a connection failure rather than a raw API error, allowing your agent to return a reauth-required signal. The user then reconnects through the standard Phase 1 OAuth flow.
