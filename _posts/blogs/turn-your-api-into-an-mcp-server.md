---
title: "How to Turn Your Product's API Into an MCP Server"
description: "Turn your product's API into an MCP server in six steps: pick the few tools worth having, add user sign-in, mark risky actions, test it and share the URL."
date: 2026-12-29
author: Abhijeet Singh
category: "MCP"
image: /blogs/turn-your-api-into-an-mcp-server/cover.png
draft: false
---

To turn your product's API into an MCP server, choose the few jobs your users would ask an AI to do, and describe each one as a tool. Let users sign in with their own account, and have every tool call your existing API as that user. Then share one URL that people add to Claude, ChatGPT or Cursor.

You don't need to rewrite your API. You need a thin layer in front of it, and some careful decisions about what goes in that layer.

The six steps are:

1. List the jobs, not the endpoints.
2. Turn each job into a tool with a clear description.
3. Let each user sign in as themselves.
4. Mark which tools change something.
5. Keep answers small and errors useful.
6. Test it the way a user will, then share the URL.

This is about letting *your users* reach *your product* from their AI app. If you want your own agent to act in other companies' apps, read [integration infrastructure for AI agents](/blogs/integration-infrastructure-for-ai-agents) instead. If the protocol is new to you, start with [what MCP is](/blogs/what-is-model-context-protocol-mcp).

## What sits where

An MCP server is a translator. The AI app asks it which tools exist, then asks it to run one. Your server calls your API and returns the answer.

![An AI app such as Claude or ChatGPT calls your MCP server, which calls your API as the signed-in user. The user signs in once on your own login page.](/blogs/turn-your-api-into-an-mcp-server/how-it-works.png)

Your API keeps doing the important work: it checks who the user is and what they may do. If a user can't delete a project in your app, the AI can't delete it for them either. That is the main reason to put MCP in front of your API and not in front of your database.

## Step 1: List the jobs, not the endpoints

If you have an OpenAPI file, a converter can turn every endpoint into a tool in minutes. That's useful for a first look. It's rarely what you should ship.

[Anthropic's guide to writing tools](https://anthropic.com/engineering/writing-tools-for-agents) calls simply wrapping existing API endpoints a common mistake, and suggests a few well-chosen tools instead. [FastMCP](https://gofastmcp.com/tutorials/rest-api), a popular Python library that includes a converter, also tells readers to choose the operations they want and not expose all of them.

The reason is simple. A developer reads your API docs once and writes code that works the same way each time. A model reads your tool list in every conversation and has to choose again. Thirty similar tools take up space and make a wrong choice more likely.

So write down what a user would say. Here is an example for TaskPad, an imaginary task tracker:

| What the user says | Endpoints involved | Tool |
|---|---|---|
| "What's on my plate this week?" | `GET /todos` | `list_tasks` |
| "Add a task to call Maya" | `POST /todos` | `create_task` |
| "I finished the report" | `GET /todos`, `PATCH /todos/{id}` | `list_tasks`, then `complete_task` |
| "Move everything late to Monday" | `GET /todos`, then `PATCH` for each task | `reschedule_tasks`, a new endpoint |
| "Change our billing plan" | `POST /billing/plan` | None. Leave it out |

Two rows deserve attention. "Move everything late to Monday" could take 40 separate calls, so it's worth adding one small endpoint that does the whole job. And the billing row is a decision: some things should stay in your app, where people can see what they're agreeing to.

Start with five to ten tools. Add more when real requests fail for lack of one.

## Step 2: Describe each tool for a reader who can't ask questions

The model picks a tool from its name, description and inputs. It can't see your docs or ask a colleague.

Compare these two descriptions of the same endpoint:

- **Weak:** "Updates a todo."
- **Better:** "Marks one task as done. Use it only when the user says they finished it. Get the task_id from list_tasks first."

The better one says when to use it, when not to, and where the id comes from. Do the same for each input. If a date must be `2026-12-29`, say so.

Name tools as actions, such as `create_task`, and use your users' words. If your app says "project" and your API says "workspace_group", the tool should say "project".

## Step 3: Let each user sign in as themselves

Many short tutorials put one API key in the server's settings. That works on your own laptop. For a product with customers, it means everyone acts as the same account.

Each user should sign in with their own account, and the AI app decides which methods you can use:

| AI app | Sign in with OAuth | A key |
|---|---|---|
| [Claude](https://claude.com/docs/connectors/building/authentication.md) | Yes | In beta for some organizations. One shared key per organization, so it can't tell users apart |
| [ChatGPT](https://developers.openai.com/api/docs/guides/developer-mode) | Yes | Not among the listed options |
| Cursor and other tools with a headers setting | Yes | Yes, each user adds their own |

So for Claude and ChatGPT, plan on OAuth. It's the flow where a user clicks Connect, lands on your login page, and presses Allow. If your product has a login but no OAuth, this is likely to be the largest part of the work.

If you build the server yourself, read the [MCP security rules](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations.md) before you write this part. Two of them are easy to miss:

- The server must check that a token was issued for it, and refuse any other token.
- When it calls another API, it must use a separate token. It must not pass along the one it received from the AI app.

Whichever way you build it, the server must take the user's identity from the token, never from an input. A tool with a `user_id` field lets the model ask for someone else's data.

## Step 4: Mark which tools change something

MCP lets you label a tool with hints. The main ones are:

- `readOnlyHint`: it only reads.
- `destructiveHint`: it can delete or overwrite something.
- `idempotentHint`: calling it twice has the same effect as calling it once.

These labels change what your users see. ChatGPT asks the user to confirm write actions by default, and treats any tool without `readOnlyHint` as a write. If you forget the label on `list_tasks`, people have to approve a simple lookup.

They are only hints, though. The real protection is still your API's permission check. For something you can't undo, keep it out of the server, or have the tool prepare the change and let the user confirm it in your app.

## Step 5: Keep answers small and errors useful

Whatever your API returns goes into the conversation. A list of 500 tasks with 40 fields each pushes out everything else.

- **Return less.** Send the fields a person would want, plus the id needed for the next call.
- **Set a sensible limit.** Return 20 results, and say how to get more or narrow the search.
- **Explain errors.** "Error 422" is a dead end. "due_date must be in the future, in the form 2026-12-29" lets the model fix it.
- **Watch the time.** [Claude's limits](https://claude.com/docs/connectors/building.md) on the web and desktop are about 150,000 characters for a result and 240 seconds for a call. Other apps and hosts can be stricter. If a job is slow, use two tools: one starts it, the other reads the result.

## Step 6: Test it the way a user will

First call each tool directly. The free [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector) lists your tools and runs them without a model, so you can separate a broken tool from a confused model.

Then add the server to a real AI app and try these:

1. Ask for each job in your own words, without naming the tool. Does it choose the right one?
2. Ask for something you left out on purpose. Does it say it can't, or does it try something else?
3. Sign in as a second user. Do they see only their own data?
4. Remove the first user's access in your product. Do their tools stop working?
5. Send a request with a missing detail. Does the model ask, or guess?

Fix wrong choices in the description first. It's the cheapest change, and often enough.

When it works, publish the URL on a help page with one line on how to add it. In Claude, anyone who can add a custom connector can use your URL without a review by Anthropic. To be listed in Claude's directory, you submit the server for approval.

## Convert, build or host: which way is right for you?

| Approach | Good when | What you still do |
|---|---|---|
| Convert your OpenAPI file | You want to see how a model handles your API, or only your team will use it | Cut the tool list, rewrite descriptions, add sign-in and hosting |
| Build it with an MCP library | You need full control, unusual tools, or your own hosting | Everything, including sign-in, hosting and protocol changes |
| Use a hosted service | You want your users to connect soon, and your API already does what the tools need | Choose the tools, write descriptions, provide your login |

viaSocket, which publishes this page, offers the third option. You describe the tools in one file, and [viaSocket hosts the server](/documentation/mcp). Here is a small version for TaskPad:

```json
{
  "name": "TaskPad",
  "slug": "taskpad",
  "instructions": "TaskPad is a task tracker. Start with list_tasks.",
  "login": {
    "mode": "oauth",
    "loginUrl": "https://taskpad.example/oauth/authorize",
    "tokenUrl": "https://api.taskpad.example/oauth/token",
    "clientId": "taskpad-mcp",
    "clientSecret": "${TASKPAD_OAUTH_SECRET}",
    "validationUrl": "https://api.taskpad.example/me"
  },
  "tools": [
    {
      "name": "list_tasks",
      "description": "Lists the user's tasks. Use it before changing anything.",
      "api": {
        "url": "https://api.taskpad.example/todos",
        "method": "GET",
        "tokenPrefix": "Bearer"
      },
      "inputSchema": {
        "type": "object",
        "properties": {
          "completed": {
            "type": "boolean",
            "description": "true for finished tasks only. Leave out for all."
          }
        }
      },
      "annotations": { "readOnlyHint": true }
    },
    {
      "name": "complete_task",
      "description": "Marks one task as done. Use it only when the user says they finished it. Get the task_id from list_tasks first.",
      "api": {
        "url": "https://api.taskpad.example/todos/{{task_id}}/complete",
        "method": "POST",
        "tokenPrefix": "Bearer"
      },
      "inputSchema": {
        "type": "object",
        "properties": {
          "task_id": { "type": "number", "description": "The id from list_tasks." }
        },
        "required": ["task_id"]
      },
      "annotations": { "destructiveHint": false, "idempotentHint": true }
    }
  ]
}
```

One command, `npx viasocket-apps mcp`, creates the server from that file, updates it later and tests it.

Know these limits before you choose it:

- **Your login:** a product without OAuth has to add two small endpoints. The [documentation](/documentation/mcp) lists what each one receives and returns.
- **Tokens:** viaSocket checks the user's token with your `validationUrl`, then sends that token to your API, which should also check it on every call. The MCP rules in step 3 ask for a separate token at that point, so raise it if your product needs a security review.
- **Time:** a tool call can take up to 30 seconds. Split longer jobs in two.
- **One tool, one endpoint:** a job that needs several calls needs a new endpoint on your side, a viaSocket automation added as a tool, or the [code tool](/documentation/mcp/code-tool), which has its own security trade-offs.

Building it yourself is the better choice if you need tools with logic of their own, longer calls, or everything on your own servers. For more on offering this under your own brand, see [white-label MCP servers for SaaS](/blogs/white-label-mcp-server-for-saas).

## Common questions

### Do I need an OpenAPI file?

No. It saves typing, because names and inputs are already written down. You'll still rewrite most descriptions, since they were written for developers.

### How many tools should an MCP server have?

There's no fixed number. Five to ten is a sensible start for one product. Too many similar tools make it harder for the model to choose, so add one only when a real request needs it.

### Will an MCP server put more load on my API?

It can, because one question may lead to several calls. Apply your normal rate limits for each user, and return a clear message when someone reaches them.

### Does an MCP server replace my API or my integrations?

No. The server uses your API. Your API still serves developers, and [embedded integrations](/blogs/embedded-ipaas-comparison) still connect your product to your customers' other apps. MCP adds one more way in, for people who work inside an AI app.

---

*To try the hosted route, follow the [MCP server guide](/documentation/mcp) or see [pricing](/pricing). Details about Claude, ChatGPT and the MCP rules come from their public documentation, checked on 29 December 2026.*
