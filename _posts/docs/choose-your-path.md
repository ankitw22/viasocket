---
title: Which path fits you
description: "Find what your product needs (users connecting their apps, an AI that acts in them, things running on their own, your product inside other AI tools, login) and the page that covers it."
updated: 2026-12-08
---

# Which path fits you

Find the row that sounds like your product, then open its page. Most products use two or three of these together, and they all share the same keys and the same user ids, so adding a second one later is small.

## Your users connect their own apps

| Your product needs to… | How viaSocket does it | Read |
| --- | --- | --- |
| Let users connect Gmail, Slack, HubSpot and more from an Integrations page | A Connect button; viaSocket keeps each user's login | [Connect users' apps](https://viasocket.com/docs/skill/connect.md) |
| Do one thing in a user's app right away, such as send an email or add a row | Runs the action for that user and returns the answer | [Run actions and hear events](https://viasocket.com/docs/skill/actions-and-events.md) |
| React when something happens in a user's app, such as a new deal or email | Delivers each new event to your product | [Run actions and hear events](https://viasocket.com/docs/skill/actions-and-events.md) |
| Show all 2,300+ apps in your own design | A catalog of every app, with a Connect button and a form for each action | [Catalog API](https://viasocket.com/docs/catalog-api.md) |
| Let users build their own automations inside your product | viaSocket's ready-made screens, shown in your product | [Prebuilt screens](https://viasocket.com/docs/embed.md) |

## AI in your product

| Your product needs to… | How viaSocket does it | Read |
| --- | --- | --- |
| Give your own AI agent (any framework) each user's apps as tools | Each connected app's actions become tools the agent can call | [Tools for your own agent](https://viasocket.com/docs/skill/agent-tools.md) |
| Add a chat assistant or an AI feature, without your own model key | viaSocket runs the model (OpenAI, Anthropic or Google) and keeps each conversation | [AI in your product](https://viasocket.com/docs/ai.md) |
| Have the AI remember each user, team or account | Long-term memory that users can see and delete | [AI memory](https://memory-api.viasocket.com/guide.md) |

## Things that run on their own

| Your product needs to… | How viaSocket does it | Read |
| --- | --- | --- |
| Run something for each user on a schedule or when an event arrives, such as a daily summary at 9 | Automations your code creates per user, with a run history and retries | [Automations](https://viasocket.com/docs/automations.md) |
| Run something for your own team, such as a nightly report to your Slack | Automations in your own viaSocket workspace | [Automations](https://viasocket.com/docs/automations.md) |
| Wait for a person's approval, a delay or an app's reply before continuing | An automation with a step that pauses | [Automations](https://viasocket.com/docs/automations.md) |

## Your product inside other tools

| Your product needs to… | How viaSocket does it | Read |
| --- | --- | --- |
| Be usable from Claude, ChatGPT or Cursor, with your own login | Hosts your API as an MCP server people add to their AI tool | [Your product's MCP server](https://viasocket.com/docs/skill/mcp.md) |
| Appear as an app inside viaSocket, so anyone can connect to it | Lists your service in viaSocket's catalog as a plug | [Build a plug](https://viasocket.com/docs/skill/plugs.md) |

## Login and teams

| Your product needs to… | How viaSocket does it | Read |
| --- | --- | --- |
| Sign-up, login, teams, roles and organizations, without storing passwords | Ready-made login screens; user accounts are kept for you | [Login and organizations](https://viasocket.com/docs/skill/login-and-orgs.md) |

## Not sure which?

Describe what you want to a coding agent with the [setup prompt](https://viasocket.com/docs/coding-agents.md). It reads all of viaSocket's documentation, picks the right paths and shows you a plan before anything is built.

## Next

- [Quickstart](https://viasocket.com/docs/quickstart.md): the four steps every path starts with.
- [What is viaSocket](https://viasocket.com/docs/concepts.md): how it works and the terms used across these docs.
