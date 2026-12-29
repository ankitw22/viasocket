---
title: "Webhook-to-Multi-App Actions: Technical Guide to viaSocket Embed via Webhook"
description: "A technical implementation guide to viaSocket's Actions via Webhook embed product: how to get each user's webhook URL when they publish a workflow, POST events from your backend, and act in several of their apps at once."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guide"
draft: false
---

Webhook-based integration is one of the most efficient patterns for connecting your SaaS product to your users' other apps. Instead of building individual API integrations, you POST a single event from your backend and let a workflow layer handle the fan-out. viaSocket's Actions via Webhook embed product is built specifically for this pattern.

This guide covers the complete technical implementation: how the webhook URL is generated, how your backend calls it, how workflows execute, and what happens when a step fails.

## How Actions via Webhook Works

When something happens in your product — a user completes onboarding, places an order, submits a form — your backend POSTs an event payload to the webhook URL of the workflow that user built. viaSocket runs the workflow, which can act in several of the 3,000+ apps on the platform.

The model has three components:

1. Your backend — fires the event as an HTTP POST
2. viaSocket's webhook endpoint — one address per workflow, which receives the event and starts the run
3. User workflows — the automations the user has configured (send email, update CRM, notify Slack, etc.)

Your event code stays the same as users add apps to their workflow. You POST the same event regardless of what the user has wired up on their end.

## Getting the Webhook URL

Each workflow has its own webhook URL. It exists once the user publishes the workflow in the [embedded builder](/documentation/embed), and your backend saves it.

### 1. Show the builder to the user

Your backend signs a short-lived token for the user with your embed secret (HS256), and your page opens the builder with it. The token has three fields:

```js
import jwt from 'jsonwebtoken'

const token = jwt.sign({
  org_id: process.env.VIASOCKET_ORG_ID,
  project_id: process.env.VIASOCKET_PROJECT_ID,
  unique_identifier: user.id // your stable ID for this user
}, process.env.VIASOCKET_EMBED_SECRET, { algorithm: 'HS256', expiresIn: '1h' })
```

This token opens the builder for that user. It is not part of the webhook URL. Never expose the embed secret or sign tokens on the client side.

### 2. Save the URL when they publish

When the user publishes or updates a workflow, the builder tells your page, and your page sends the workflow's ID to your backend. The backend reads the workflow itself instead of trusting a URL from the browser:

```js
const flows = await viasocket.user(user.id).listFlows()
const flow = flows.find((f) => f.id === flowId)
if (!flow) return res.sendStatus(404) // not this user's workflow
await db.saveFlow(user.id, flow.id, flow.webhook)
```

### Webhook URL Format

The URL takes this form:

    https://flow.sokt.io/func/<script_id>

Keep it on your server. Anyone who has the URL can run that user's workflow, so treat it like a password. When the user pauses or deletes the workflow, drop the URL.

## Posting an Event

POST JSON to the URL from any backend, language, or framework. Include whatever fields your workflows need to act on — there is no required schema. viaSocket passes the entire payload to the workflow as trigger data.

Example using curl:

```bash
curl -X POST "https://flow.sokt.io/func/$SCRIPT_ID" \
  -H "Content-Type: application/json" \
  -d '{"event": "order.placed", "user_id": "usr_123", "amount": 49.99}'
```

## Workflow Execution

Each POST runs one workflow: the one that owns the URL. That workflow can act in several apps. For example, one run sends a welcome email, creates a HubSpot deal, and posts to Slack.

If a user has built several workflows for the same event, POST to each saved URL.

By default, your backend gets the last step's result in the response. Keep these limits in mind:

- A run may take up to 58 seconds. If you don't need the result, send the POST from a background job so your users don't wait for it.
- If the run pauses, for example for an approval email, you are answered at once without the final result.
- A failed step still answers 200, so check the response body, not only the status.

## Reliability: When a Step Fails

If a step fails, the steps after it still run. The error is in the run history, which keeps ordinary runs for 14 days and failed or paused ones for 30.

You don't have to watch it by hand. viaSocket can send your server a list of failed workflows about every 15 minutes, through [failure alerts](/documentation/connect/alerts). Match each one to the `script_id` you saved, and tell the user.

The documentation doesn't say how failed steps are retried, so don't rely on retries. For high-stakes events, keep your own record of what you sent, and give each event an ID so that sending it twice does no harm. If you need specific delivery guarantees, contact viaSocket support.

## Per-User Data Isolation

Each webhook URL belongs to one workflow of one user, and it runs on that user's own connected accounts. An event posted to User A's URL can't start User B's workflow.

viaSocket runs whichever URL you call, so the lookup is your responsibility. Store each URL against its owner, choose it by the user the event belongs to, and never send it to the browser.

## Setup Checklist

Before going live:

- Get your org_id, project_id and embed secret from the viaSocket dashboard
- Store your embed secret securely (server-side only; never in client code)
- Save each workflow's URL when the user publishes it, and drop it when they pause or delete it
- Test the webhook URL with a sample payload
- Confirm the user's workflow is active before firing production events
- Check the response body for failed steps, not only the status code
- Save your failure alert address in the project settings

## When to Use Actions via Webhook vs. Other Embed Products

Actions via Webhook is the right choice when your backend can fire events but you do not want to build or maintain individual app integrations. It requires no public API on your side and works from any backend stack.

If you only need one fixed action, such as posting to the user's Slack, you don't need a workflow: [run the action](/documentation/actions) from your code. If your AI agent needs to call third-party apps, use [agent tools](/documentation/agent-tools).

## FAQ

### What does the webhook URL look like?

It follows the format `https://flow.sokt.io/func/<script_id>`, where `<script_id>` is the ID of the user's workflow.

### Is the webhook URL unique per user?

It is unique per workflow, and each workflow belongs to one user. A user with three workflows has three URLs. Events posted to a URL run only that workflow.

### Do I need a public API to use Actions via Webhook?

No. Your backend fires HTTP POSTs to viaSocket's endpoint. viaSocket handles all the downstream app API calls. The one exception is alerts: to receive them, your server needs a public https address.

### What happens if a workflow action fails?

The remaining steps still run, and your POST still gets a 200. The error is kept in the run history for 30 days, and viaSocket can send your server a list of failed workflows about every 15 minutes.

### Can one event trigger multiple workflows?

No. One POST runs one workflow, which can act in as many apps as the user added. If the user has several workflows for the same event, POST to each one's URL.
