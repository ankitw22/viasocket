---
title: "Webhook Triggers in viaSocket: Technical Implementation Guide"
description: "A technical guide to receiving and processing inbound webhooks in viaSocket: how to configure a webhook trigger, retrieve your endpoint URL, validate payloads, and build reliable event-driven workflows."
date: 2026-10-26
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guide"
draft: false
---

Webhooks let external services push events directly to your viaSocket workflows the moment something happens — a payment completes, a form is submitted, a record changes. Instead of polling an API, your workflow waits and reacts.

This guide explains how to set up a webhook trigger in viaSocket, get your inbound endpoint URL, validate incoming payloads, and handle events reliably.

## How Inbound Webhooks Work in viaSocket

Every workflow in viaSocket can start with a webhook trigger. When you add a webhook trigger step, viaSocket generates a unique endpoint URL for that workflow. Any HTTP POST to that URL fires the workflow with the posted payload as the trigger data.

The pattern is:

1. You create a workflow and add a webhook trigger
2. viaSocket gives you a unique endpoint URL
3. You register that URL with the external service (Stripe, GitHub, your own app, etc.)
4. The external service POSTs events to the URL
5. viaSocket executes the workflow with the event payload

## Getting Your Webhook Endpoint URL

The endpoint URL is generated when you add a webhook trigger to a workflow. The URL follows this format:

    https://flow.sokt.io/func/<script_id>

where `<script_id>` is the ID of that workflow. You can find the URL in the trigger step inside the workflow editor. Copy it and paste it into the external service's webhook settings.

Each workflow gets its own distinct URL. If you need to handle events from multiple services, create a separate workflow for each source.

## Validating Incoming Payloads

Treat the address as public: anyone who has it can send data to your workflow. Start by checking whether you need a webhook at all. If the app is one of viaSocket's 3,000+ and has a trigger for the event you want, use [that trigger](/documentation/events) instead. The user connects their account, and there is no URL to register or signature to check. Apps that can't push events are checked every 15 minutes by default, or every 5 at the fastest.

When you do need a webhook, most webhook senders include a signature header so you can verify the request is genuine and has not been tampered with. How you handle this in viaSocket depends on the sender.

### Check a Secret in Every Step That Acts

If you control the sender, add a secret header to the request and check it in your workflow. In a code step, headers are at `context.req.headers`, in lower case:

```js
if (context.req.headers['x-flow-key'] !== '<your key>') return { refused: true }
```

One detail catches people out. `return` ends only that step, not the whole run, and later steps still run after a step fails. So put the check in every step that sends, creates, or changes something, not only in the first one.

### Verifying a Signed Webhook

Services such as Stripe (`Stripe-Signature`) and GitHub (`X-Hub-Signature-256`) sign the exact bytes they send. To verify a signature you need that raw body, and viaSocket's docs describe only the parsed body, at `context.req.body`. The safer route is to verify on your own server:

1. Point the service's webhook at your server
2. Verify the signature there against the raw body, with the service's own library or a constant-time comparison
3. Reject anything that doesn't match
4. POST the verified event to your viaSocket URL with your secret header

## Handling Event Payloads

The entire POST body is available as trigger data in your workflow steps, at `context.req.body` in code. You can reference any field in subsequent steps using viaSocket's variable picker.

A few practical considerations:

- Most services send JSON. viaSocket parses the body automatically and makes fields accessible as named variables.
- Some services send form-encoded data. Check the sender's documentation and parse accordingly in a code step if needed.
- If the sender retries on non-2xx responses, make your workflow idempotent where possible — processing the same event twice should not create duplicate side effects.

## Responding to the Sender

By default, the sender waits for the workflow and gets the last step's result back. You can also set a fixed response. This means:

- You can use a webhook workflow like a small API: post some data and read the answer from the response
- A run may take up to 58 seconds, so keep it shorter than the sender's timeout
- If the run pauses, for example to wait for an approval email, the sender is answered at once and never sees the final result
- A failed step doesn't stop the run, and the sender still gets a 200, so a 200 doesn't prove that every step worked

If the sender posts a list, you can also have the workflow run once for each item. The sender then gets a "Flow Queued" answer straight away, without results.

For critical workflows, save incoming events in the first step so you have a record independent of whether later steps succeed.

## Reliability and Failures

When a step fails, the next steps still run. In a code step, check the earlier result (`context.res.<stepname>?.error`) before you act on it.

Every run is kept in the run history for 14 days, and failed or paused runs for 30, so you can see what arrived and which step failed. viaSocket can also send your server a list of failed workflows about every 15 minutes, through [failure alerts](/documentation/connect/alerts).

The documentation doesn't say how failed steps are retried, so don't build on retries. If a step must succeed, handle the failure in the workflow, or keep your own record and send the event again. For specific delivery guarantees, contact viaSocket support.

## Common Setup Mistakes

### Registering the wrong URL

Double-check the URL you paste into the external service. A single character difference means events go nowhere. Test with a sample payload immediately after registering.

### Not activating the workflow

A workflow must be active to receive events. A draft or paused workflow will not process incoming webhooks even if the URL is correct.

### Skipping payload validation

Anyone who discovers your webhook URL can POST arbitrary data and trigger your workflow. Always check a secret in the workflow, or verify the signature on your server first.

### Trusting a 200 response

A 200 means that viaSocket received the event. It doesn't mean that every step worked, because a failed step still answers 200. If the sender needs to know the outcome, have the last step check the earlier results and return a clear status in the response body.

## FAQ

### What is the inbound webhook URL format?

It follows the format `https://flow.sokt.io/func/<script_id>`, where `<script_id>` is the ID of the workflow. Find the full URL in the webhook trigger step inside your workflow editor.

### Can I use the same webhook URL for multiple services?

Technically yes, but it is not recommended. Use separate workflows with separate URLs for each source so you can apply source-specific validation and routing logic independently.

### How do I verify a Stripe or GitHub webhook signature?

Verify it on your own server, where you have the raw request body, then POST the event to viaSocket with a secret header that your workflow checks. If viaSocket has a trigger for that app and event, use the trigger instead and skip the signature.

### What happens if a step in my workflow fails?

The remaining steps still run, and the sender gets a 200. The error is in the run history, which keeps failed runs for 30 days. Most senders won't send the event again after a 200, so save the event in your first step if you may need to send it again yourself.

### Does viaSocket support webhook authentication headers?

Yes. A code step can read any header in the incoming request, for example `context.req.headers['x-flow-key']`. Do the check in every step that acts, because stopping one step doesn't stop the next.
