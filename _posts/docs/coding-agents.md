---
title: Set up with a coding agent
description: "Paste one prompt into Cursor, Claude Code or Codex, and the agent installs viaSocket, plans the integration with you, builds it and tests it on a real account."
updated: 2026-12-08
---

# Set up with a coding agent

The quickest way to add viaSocket to a product is to let a coding agent build it. You paste one prompt into Cursor, Claude Code or Codex inside the project and describe what you want. The agent shows you a plan, builds it, tests every call on a real account and reports what it did.

You take part at four points:

| When | What you do | Why |
| --- | --- | --- |
| Start | Paste the prompt and say what you want to build | The agent builds for your use case, not a generic sample |
| Keys | Click **Allow** on one sign-in page | Registers the product with viaSocket and saves its keys |
| Plan | Read the plan and say yes, or correct it | You decide which apps and actions, and who picks each value |
| Test | Connect a test account when asked | Every call is proven on a real account before it's built on |

Prefer to write the code by hand? The [Quickstart](https://viasocket.com/docs/quickstart.md) walks through the same steps. Both end in the same code.

## What the agent reads

viaSocket publishes its documentation in a form written for coding agents, called the skill: every capability, the exact addresses, keys and field names, and the order every job follows. The agent saves a short pointer file, `viasocket-integrations/SKILL.md`, which fetches the current skill each time it's used, so the agent never works from an outdated copy. The skill is open source under MIT at [github.com/Walkover-Web-Solution/viasocket-apps](https://github.com/Walkover-Web-Solution/viasocket-apps).

## 1. Paste the setup prompt

Open the project in your coding agent and paste:

```text
Install the viaSocket skill. Download this file exactly and save it as viasocket-integrations/SKILL.md wherever this project keeps skills or rules:
https://viasocket.com/docs/skill-install.md

It is short on purpose: it fetches the full, current skill each time it is used. Do what it says.
If VIASOCKET_EMBED_SECRET is not in .env, run the setup command from the skill's setup page; I will click Allow in the browser.
If my backend is Node.js, make every viaSocket call through the viasocket-apps npm package (npm install viasocket-apps). If it is Python, use the viasocket PyPI package (pip install viasocket). Otherwise follow https://viasocket.com/docs/skill.md?format=http.
Build it complete for my use case. Before any code, show me your plan and wait for my yes: which actions, who picks each one, and for every value who supplies it (my code, my user in a picker, or my product's AI). Test every call on a real connection before you build on it, then report each line of the skill's "Finished when" list.

Ask me what I want to build first.
```

Then describe what you want, in your own words. For example: "Let our users connect their HubSpot, and create a deal whenever someone books a demo in our app."

## 2. Click Allow once

The agent runs `npx -y viasocket-apps setup --no-open` and sends you a link. Open it, pick your viaSocket workspace and click **Allow**. That saves the product's three keys, and your own developer token, in the project's `.env` file. The agent never sees or prints the secret.

## 3. Approve the plan

Before writing any code, the agent lists which apps, actions and triggers it will use, and for every value who supplies it: the product's code, the user (picked once, or each time), or the product's AI. Correct anything that's wrong, then say yes.

## 4. Connect a test account

The agent asks you to open a link and connect a test account for each app, for example your own Slack. Anything it couldn't test on a real account is marked **UNTESTED** in the report, with the reason.

## 5. Read the report

The agent finishes with what changed, what it tested and what's still open.

## Other ways in

| Way | Address | What it's for |
| --- | --- | --- |
| viaSocket MCP server | `https://connect.viasocket.com/mcp` | Add it to an AI tool's MCP settings and sign in; its tools build and run your own automations, with no key to paste |
| Docs for AI tools | [`/llms.txt`](/llms.txt), [`/AGENTS.md`](/AGENTS.md), [`viasocket.com/docs`](https://viasocket.com/docs/index.md) | Plain-text versions of these docs, for any AI tool to read |
| Node.js SDK and CLI | `npm install viasocket-apps` | Typed calls on a Node.js backend; `npx viasocket-apps --help` lists the commands |
| Python SDK | `pip install viasocket` | Calls from a Python backend |

## Keep these private

- `VIASOCKET_EMBED_SECRET`, `VIASOCKET_AGENT_TOKEN` and every `script_id` stay on the server, in `.env` or the product's database. Never paste them into a chat, a screenshot or a commit.
- If one leaks, replace it: open the embed project's **Settings**, then **Signing secret**, then **Replace**, and update every server's `.env` at once. Connections and flows keep working.

## Next

- [What is viaSocket](https://viasocket.com/docs/concepts.md): the terms the agent will use in its plan.
- [Which path fits you](https://viasocket.com/docs/choose-your-path.md): ideas for what to ask the agent to build.
