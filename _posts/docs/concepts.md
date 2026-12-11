---
title: What is viaSocket
description: "How viaSocket lets your product and its AI work inside the apps your users already use: how it works, what it saves, how it stays safe, and the terms used across these docs."
updated: 2026-12-08
---

# What is viaSocket

viaSocket lets your product work inside the apps your users already use. A user connects their Gmail, Slack, HubSpot or any of 2,300+ apps once, and from then on your product, or its AI, can send, read and update things there on their behalf. viaSocket holds the logins and keeps them working, so your team never builds or maintains an integration.

## How it works

1. **Your user clicks Connect** next to an app in your product, for example "Connect Slack".
2. **They approve on the app's own screen.** Slack's own consent page opens. Your product never sees their password.
3. **Your product can now act in that app for that user:** post a message, add a row, create a deal, or read their data, whenever your product or its AI decides to.
4. **Your product hears what happens there.** When a new message, email or deal arrives, viaSocket tells your product, so it can react.
5. **viaSocket keeps it working.** Logins are refreshed, app changes are handled, and if a user's access expires your product is told so it can ask them to reconnect.

## What it saves your team

Connecting one app yourself is a small project. Connecting the tenth is a permanent job. viaSocket does the parts that never end:

| The job | Building it yourself | With viaSocket |
| --- | --- | --- |
| Asking the user's permission | Register a developer app with every service and build its login flow | One Connect button; viaSocket owns each app's login |
| Keeping the logins | Store every user's access tokens securely, in your own database | viaSocket holds them; your database keeps only a connection id |
| Keeping logins alive | A job that refreshes tokens and handles failures | Done for you; you're told when a user must reconnect |
| Talking to each app | Learn and maintain each app's API, limits and errors | One way to call every app |
| Hearing events | Public endpoints, signature checks, retries and polling | viaSocket delivers each event to your product |

## Is it safe

- Users approve access on the app's own consent screen, and can revoke it.
- Your product never sees a user's password, and your database never stores their tokens.
- viaSocket holds SOC 2 Type II and ISO 27001:2022, and is GDPR and CCPA compliant.
- viaSocket only runs an action when your product asks for it, for the user it names.

## When to use it

- Your product or its AI needs to read, write or react to things in your users' apps.
- Your users must connect their own accounts, and you'd rather not store their logins.
- You want your own AI agent to use each user's apps as tools.
- You want things to run on their own for each user: on a schedule, when something happens in an app, or when your product calls.

You don't need viaSocket if your product never touches another app, or if you can't get the account owner's consent: viaSocket never bypasses the permissions an app asks for.

## The ten words used across these docs

The rest of the docs use these terms. Each one maps to something in the flow above.

| Word | What it is | Where it lives |
| --- | --- | --- |
| **Workspace** | Your viaSocket account. Its id is `VIASOCKET_ORG_ID`. | `.env` |
| **Embed project** | Your product's place in viaSocket. One per product. Its id is `VIASOCKET_PROJECT_ID`. | `.env` |
| **Signing secret** | The key that proves calls come from your server. `VIASOCKET_EMBED_SECRET`. Never in browser code, a commit or a log. | `.env`, server only |
| **User id** (`userId`) | Your product's own id for one of your users, as a string. One id per person, forever: every connection and flow is kept under it. Never an email or a session id. | Your database |
| **Connection** and **`auth_id`** | A user's login to one app. Each has an `auth_id`. A user can connect the same app twice (work and personal Gmail), so store it per user and per app. An app with no login uses `NoAuth`. | Your database |
| **App slug** | An app's name in code, such as `slack` or `google-sheets`. Exact and case-sensitive. | Your code |
| **Action** and **trigger** | An action does something (`Send_Message`); a trigger reports something that happened (`New_Message_in_Channels`). Each has a **key** and a **version** (`v110`). | Your code |
| **Enabled app** and **`script_id`** | Enabling an app for one user's connection makes a small flow that can run any of that app's actions. Its `script_id` works like a password: whoever holds it can act in that user's app. | Your database, server only |
| **Flow** | An automation viaSocket runs on its own: on a schedule, when an app event arrives, or when your product calls its webhook. It keeps a run history and can retry. | viaSocket |
| **Plug** | A service added to viaSocket as an app, so anyone's automations and products can connect to it. You can build one for your own API. | viaSocket |

Two more appear later:

- **Embed token:** a short-lived token your server signs for one user with the signing secret. The browser uses it to open the Connect popup; the secret never leaves your server.
- **Agent token** (`VIASOCKET_AGENT_TOKEN`): your own developer token. It signs what belongs to your product itself (its own automations, its MCP server, its plug), never calls made for your users.

### What viaSocket holds, and what your server stores

| viaSocket holds | Your server stores |
| --- | --- |
| Each user's OAuth tokens and app credentials, refreshed | The three keys in `.env` |
| The OAuth clients for 2,300+ apps | Each user's `auth_id`, per app |
| Retries, rate limits, run history and alerts | Each enabled app's `script_id`, next to its `auth_id` |
| The flows and the handlers for each user's events | What a user picked once after connecting (their site, their channel) |

Your server always checks that the signed-in user owns an `auth_id` or `script_id` before using it. viaSocket only checks that the connection belongs to your product, not to which of your users.

### The same flow, in calls

1. Your server signs an embed token for the user; the browser opens viaSocket's Connect popup with it.
2. viaSocket returns an `auth_id`. Your server checks it is in that user's connections and stores it.
3. Your server enables the app for that connection once and keeps the `script_id`.
4. Your server runs any action with the `script_id`, the action's key, its version and its inputs.
5. To hear events, your server subscribes to a trigger for that user; viaSocket runs your handler for each event.

## Next

- [Quickstart](https://viasocket.com/docs/quickstart.md): see it work end to end with Slack.
- [Set up with a coding agent](https://viasocket.com/docs/coding-agents.md): have a coding agent build it in one sitting.
- [Which path fits you](https://viasocket.com/docs/choose-your-path.md): match what your product needs to what viaSocket does.
