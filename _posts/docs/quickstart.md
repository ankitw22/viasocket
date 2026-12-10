---
title: Quickstart
description: "See viaSocket work end to end with Slack: a user connects, your product posts a message as them and hears about new ones. About 15 minutes."
updated: 2026-12-08
---

# Quickstart

This page shows the whole idea working once, with Slack as the example. A test user connects their Slack, your product posts a message in their workspace, and your product is told when a new message arrives. Every app works the same way, and every later guide builds on these four steps.

## The four steps

| Step | What it shows |
| --- | --- |
| 1. Get your keys | Your product is registered with viaSocket |
| 2. Connect a test account | A user connects Slack without your product ever seeing their password |
| 3. Run an action | Your product does something in that user's Slack |
| 4. Hear an event | Your product finds out when something happens in their Slack |

The first sentence of each step says what it does; the code follows. To have a coding agent do all four instead, see [Set up with a coding agent](https://viasocket.com/docs/coding-agents.md).

## Before you start

**You need:** Node.js 20 or later, a viaSocket account (free), and a Slack workspace you can test with. On another backend language, port the module in step 1 (it is plain HTTP) and make the same calls.

## 1. Get your keys

You register your product with viaSocket once and get three keys that prove later requests come from your product.

Run this in your project folder:

```bash
npx -y viasocket-apps setup --no-open
```

It prints a sign-in link. Open it, pick your workspace and click **Allow**. The command writes three keys to your project's `.env`:

| Key | What it is |
| --- | --- |
| `VIASOCKET_ORG_ID` | your workspace id |
| `VIASOCKET_PROJECT_ID` | your product's embed project |
| `VIASOCKET_EMBED_SECRET` | the signing secret: server only, never in browser code, a commit or a log |

It also writes `VIASOCKET_AGENT_TOKEN`, your own developer token, and warns you if `.env` isn't in `.gitignore`.

No terminal on a machine your browser can reach (for example a cloud sandbox)? Open `https://flow.viasocket.com/embed-keys?name=<your product's name>`, click **Create keys**, then **Copy**, and paste the three lines into `.env`.

Now add the apps module. Copy the module from [the Apps API page](https://viasocket.com/docs/apps-api.md) into `viasocket.js` on your server and install its one dependency:

```bash
npm install jsonwebtoken
```

`viasocket.js` must be an ES module: set `"type": "module"` in `package.json`, or name it `viasocket.mjs`.

**Check it works:**

```bash
node --env-file=.env --input-type=module -e "import { listConnections } from './viasocket.js'; console.log(await listConnections('apps-api-test-user'))"
```

An empty list `[]` means your keys are right. A 401 means the secret or one of the ids is wrong.

## 2. Connect a test account

A person clicks Connect and approves on Slack's own screen, exactly as your users will. viaSocket keeps that login, and your product gets an id for it.

Your users will connect apps through a Connect button in your product. While you build, connect a test account from the terminal instead:

```bash
npx -y viasocket-apps connect slack --user apps-api-test-user --no-open
```

Open the link it prints, click **Connect** and sign in to Slack. When it finishes, viaSocket has enabled Slack for that test user.

`apps-api-test-user` is the user id for this test. In your product, `userId` is always your own id for the signed-in user.

Find the connection's `auth_id`:

```bash
node --env-file=.env --input-type=module -e "import { listConnections } from './viasocket.js'; console.log(await listConnections('apps-api-test-user'))"
```

Copy the `id` of the Slack connection. That is the `auth_id` (not `auth_row_id`).

## 3. Run an action

Your product sends a message in that user's Slack, as them. Every one of Slack's 29 actions runs the same way.

Save this as `quickstart.mjs`, put your `auth_id` in it, and run `node --env-file=.env quickstart.mjs`:

```js
import { findEnabledApp, enableApp, listOptions, runAction } from './viasocket.js'

const userId = 'apps-api-test-user'
const authId = '<the auth_id from step 2>'

// One enabled app per user and connection. Look for it first, then keep its script_id (it's a secret).
const scriptId = (await findEnabledApp(userId, 'slack', authId)) || (await enableApp(userId, 'slack', authId))

// The channel is a field the user picks, so list the options from their own Slack.
const { options } = await listOptions(userId, 'slack', 'Send_Message', { fieldKey: 'destination.channel_id', authId })
console.log(options.slice(0, 5)) // [{ label, value }, ...]

// Send a message as this user, with the action's key and version.
const result = await runAction(scriptId, 'Send_Message', {
  destination: { messageto: 'channel', channel_id: [options[0].value] },
  markdown_content: 'Hello from viaSocket'
}, { version: 'v110' })
console.log(result) // Slack's answer: ok, ts, channel, message
```

The message appears in the first channel listed. Where do `Send_Message`, `v110` and the input names come from? Every action has its own page with its key, version and inputs: [Slack](https://viasocket.com/docs/slack.md) lists all 29 actions and 8 triggers.

## 4. Hear an event

Your product asks to be told about new messages in a channel. From then on, each new message reaches your product, with nothing for the user to do.

Subscribe the test user to Slack's **New Message in Channels** trigger. For each new message, viaSocket runs a small handler that you write, which sends the event to your own API.

```js
import { listActions, sampleEvent, subscribeEvent } from './viasocket.js'

const userId = 'apps-api-test-user'
const authId = '<the auth_id from step 2>'
const triggerInput = { channel_id: '<a channel id from step 3>' }

// Look at one real event first, so your handler maps the right fields.
const { actions } = await listActions(userId, 'slack', { type: 'trigger' })
const trigger = actions.find((a) => a.key === 'New_Message_in_Channels')
console.log(await sampleEvent(trigger.action_id, authId, null, triggerInput))

// The handler runs on viaSocket for each event. It posts to your API with your own auth header.
const handler = `await axios.post("https://your-app.com/api/viasocket-events",
  { event: context.req.body, user: "${userId}" },
  { headers: { authorization: "Bearer <a token your endpoint accepts for this user>" } })`

const subscriptionId = await subscribeEvent(userId, 'slack', 'New_Message_in_Channels', authId, triggerInput,
  { code: handler }, { version: 'v29' })
console.log(subscriptionId) // a script_id: store it with the user, server only
```

Post a message in that channel; your endpoint receives it. Store the subscription's id, the trigger key, its version, the inputs and the handler in your database: viaSocket's flow list returns the id but not the handler.

## Common errors

| Error | What it means |
| --- | --- |
| 401 on any call | The signing secret or one of the ids in `.env` is wrong |
| 404 on an app slug | The slug is wrong; slugs are exact and case-sensitive (`ZohoFSM`, not `zohofsm`) |
| "Flow is currently paused" | The enabled app was paused; resume it with `setFlowStatus(userId, scriptId, 1)`, don't enable it again |
| `host_not_allowed` | Your environment blocks a viaSocket host; allow `viasocket.com`, `flow-api.viasocket.com`, `flow.sokt.io` and `plug-service.viasocket.com` |

## What you just built, and what's next

One user connected Slack, your product acted in it and now hears from it, and no one built a Slack integration. Your server holds three keys, one `auth_id` and two `script_id`s; viaSocket holds the Slack login. Next:

- [Connect your users' apps](https://viasocket.com/docs/skill/connect.md): the Connect button in your product.
- [Tools for your own agent](https://viasocket.com/docs/skill/agent-tools.md): give your AI each user's apps as tools.
- [Set up with a coding agent](https://viasocket.com/docs/coding-agents.md): let your coding agent build the rest.
