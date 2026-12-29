---
title: "Browser Automation for AI Agents: How to Act on Sites That Have No API"
description: "A practical guide for developers building AI agents that need to act on websites with no public API. Covers when to use browser actions vs API calls, how to handle logins and CAPTCHAs, and how viaSocket's AI uses a browser alongside 3,000+ connected apps."
date: 2026-11-02
updated: 2026-12-29
author: Abhijeet Singh
category: "Technical Guide"
draft: false
---

Not every website has an API. Government portals, supplier dashboards, legacy intranet tools, and many SaaS products that predate the API era offer no programmatic access at all. For an [AI agent](/features/ai-agent) that needs to get work done across a user's full software stack, that is a hard wall — unless the agent can use a browser.

This guide covers when browser automation is the right tool for an AI agent, how to design around the tradeoffs, and what managed [browser actions](/features/browser-actions) look like in practice.

## Why AI agents need browser access

Most agent architectures give the agent a set of tools — API calls it can make, actions it can take — and let the language model decide which to use. This works well when every system the agent needs to reach has a reliable API. In practice, that is rarely true.

The gap shows up in predictable places:

- **Government and regulatory portals** — tax filings, permit submissions, compliance reporting. These are often web forms with no API and no plans to add one.
- **Supplier and vendor portals** — procurement, invoicing, inventory look-ups on partner systems. Common in logistics and manufacturing.
- **Legacy web applications** — older ERP systems, industry-specific tools, anything built in the 2000s that was never modernised.
- **SaaS products without public APIs** — some tools expose no API to third parties, or only expose parts of their functionality.
- **Websites as data sources** — research tasks, price monitoring, information gathering from public pages.

In all of these cases, the only way a human does the work is through a browser. An agent that can do the same thing becomes genuinely useful in contexts where a pure-API agent cannot operate.

## Browser actions vs API calls: choosing the right tool

Browser automation and API calls are not interchangeable. Each has a different cost structure, reliability profile, and maintenance burden. Part of good [tool-calling infrastructure for AI agents](/blogs/tool-calling-infrastructure-for-ai-agents) is knowing when to use each.

### Use an API when one exists

An API call is faster, more reliable, and easier to observe than a browser action. It returns structured data directly, does not depend on the visual layout of a page, and does not break when the UI is redesigned. If the system you need to reach has a public API — or if viaSocket already has a connector for it — use that.

### Use browser automation when there is no API

When no API exists, browser automation is not a workaround; it is the correct tool for the job. The tradeoffs to understand:

| Factor | API call | Browser action |
|---|---|---|
| Speed | Fast (milliseconds) | Slower (seconds per step) |
| Reliability | High — structured contract | Lower — depends on page structure |
| Maintenance | Low — API changes are versioned | Higher — UI changes can break selectors |
| Capability | Limited to what the API exposes | Anything a human can do in a browser |
| Auth complexity | OAuth / API key | Session-based, often requires login |

The decision is straightforward: prefer APIs; use the browser where there is no API and the task genuinely requires it.

### Mixing browser and API in a single agent task

Many real agent tasks span both. A workflow might pull an order ID from your product's database via API, log into a supplier portal via browser to look up the shipment status, then post the result back to a Slack channel via API — all in one run.

viaSocket's browser is built into its own AI, which can also act in the user's connected apps. So a single task can mix browser steps with actions across 3,000+ apps, and the AI picks the tool for each step.

## How managed browser actions work

There are two broad ways to add browser automation to an AI agent: use an open-source library your team manages, or use a managed service.

### Open-source browser automation

Libraries like Playwright, Puppeteer, and browser-use give you full control. You write the automation code, manage the browser infrastructure, handle session state and cookies, and deal with failures yourself. This works well for controlled, single-tenant scenarios — scraping a specific site, automating an internal tool — where your team owns the target environment.

In a multi-tenant SaaS product, these libraries create real operational problems:

- **Session isolation** — each user's browser session needs to be completely isolated. Cross-contamination of session state is a serious security issue.
- **Infrastructure** — running browsers at scale requires dedicated workers, memory-heavy containers, and careful capacity planning.
- **Monitoring** — when a run fails, you need to know which customer was affected, which step failed, and why.
- **Retries and recovery** — transient failures (network blips, slow page loads) need handling without losing the user's work.

Building all of this yourself is a significant engineering project, and it is not the core product you are trying to ship.

### Managed browser actions (viaSocket)

viaSocket's [browser actions](/features/browser-actions) are the managed alternative. The browser is built into [viaSocket's AI](/documentation/ai/tools). You send it a task from your server, and it opens the site, clicks, types, and submits forms. If you run your own agent on another framework, have it hand the browser task to viaSocket's AI.

What it can do:

- **Browse and navigate** — it opens websites and moves between pages.
- **Interact with pages** — it clicks buttons, fills in forms, and scrolls.
- **Read the page** — it extracts information for the next step.
- **Sign in with saved logins** — the user types their login on a one-time page, and the browser signs in as them. Your server and the model never see the password.
- **Ask the user for help** — when a site shows a CAPTCHA or asks for a passkey or code, the AI gives a link to its live browser, and the user finishes that step.
- **Combine with API actions** — it can mix browser steps with actions from 3,000+ apps in one task.

Plan for the time it takes. Each browser step takes about 5 to 12 seconds, which is longer than an ordinary request can wait. Send the task so that the answer comes back [over a websocket or to a webhook](/documentation/ai/delivery).

## Keeping each user's logins separate

For a developer building a multi-tenant product, the most important question is whose login the browser uses. What one user's agent does must not touch another user's account.

This is easy to state and surprisingly hard to get right with DIY browser automation, particularly when you are dealing with:

- Shared cookie jars or session stores
- Browser pools that inadvertently reuse authenticated sessions
- Cached credentials leaking across requests

With viaSocket, each user's saved logins are kept separately. The browser uses the logins that belong to that user, or one that your team chose to share with everyone. You can also turn saved logins off for a task, or choose exactly which login a site should use.

Ask any vendor how it separates browser sessions between users, and test it with two accounts before you launch.

## Following what the browser did

Debugging a failed browser action is different from debugging a failed API call. There is no structured error response from the target site; the agent navigated somewhere, clicked something, and either the page did not behave as expected or the information was not where it was expected to be.

Two habits help. Over a websocket, your product receives a message as each tool starts and finishes, so you can show progress to the user. And the answer doesn't list the pages it used on its own, so ask for the addresses in your prompt, then keep them with the result.

## What teams build with browser actions

Three kinds of work come up most often:

**Portals without APIs** — Pull reports or submit forms on supplier and government portals. Common in procurement, logistics, and compliance workflows where the authoritative system of record has no API.

**Research tasks** — Gather information from websites and save it into a sheet or CRM. A user asks "find the current pricing for these five vendors" and the agent opens each site, reads the relevant page, and populates a spreadsheet.

**Legacy systems** — Work with older web tools that never shipped an API. Many businesses run on software from the 2000s and 2010s that will not be replaced soon. Browser automation is often the only viable integration path.

## When to evaluate alternatives

### Model Context Protocol (MCP)

[Model Context Protocol](/blogs/what-is-model-context-protocol-mcp) is a standard for connecting AI models to external tools and data sources. It is well-suited to cases where the tools you need are available as MCP servers and your agent infrastructure supports the protocol. MCP does not help when the target system has no API — that is the gap that browser automation fills.

### Screen automation tools (RPA)

Robotic Process Automation tools like UiPath and Automation Anywhere are mature options for browser and desktop automation, particularly in enterprise environments. They carry significant licensing and implementation overhead and are built for IT-managed automation rather than per-user AI agent tasks in a SaaS product.

### Writing your own browser layer

As covered above, this is viable for single-tenant or tightly scoped use cases. For multi-tenant SaaS at any scale, the infrastructure and operational overhead is substantial.

## Related features

Browser actions work best as part of a broader agent capability stack:

- **[AI agents](/features/ai-agent)** — viaSocket's AI, which decides when to use the browser and what to do with the result.
- **[In-app AI chatbots](/features/ai-chatbots)** — if your product includes a chat assistant, that assistant can use browser actions to help users with tasks on sites that have no API.
- **[Agent tools](/documentation/agent-tools)** — if you already run your own agent, give it actions in your users' apps, and hand browser tasks to viaSocket's AI.

## Getting started

You don't need to run browsers yourself to add this. Send viaSocket's AI a task from your server, let the user save their login for the site, and receive the answer when the work is done. The [documentation](/documentation/ai/tools) has the code for each step.

For developers building AI agents that need to reach the web's ungoverned corners — the portals, the legacy tools, the API-less SaaS — a browser is often the only way in.

## FAQ

### Can an AI agent interact with websites that have no API?

Yes. Browser automation lets an agent navigate pages, click buttons, fill in forms, and read content — the same actions a human takes — on websites that offer no API. Some sites stop it with a CAPTCHA or a login check, and then the user has to step in.

### How is managed browser automation different from using Playwright or Puppeteer directly?

Open-source libraries give you the automation primitives, and your team handles the browser infrastructure, sessions, logins, and failures. With viaSocket you send a task in plain words and its AI runs the browser, including saved logins and a way for the user to take over at a CAPTCHA. You give up some control over each click in return.

### Can browser steps be mixed with API calls in a single agent task?

Yes. viaSocket's AI can mix browser steps with API actions across 3,000+ apps in a single task, and it chooses the tool for each step.

### When should I use an API instead of the browser?

Always prefer an API when one is available. API calls are faster, more reliable, return structured data, and do not break when a UI is redesigned. Use browser automation for systems where no API exists or where the API does not expose what you need.
