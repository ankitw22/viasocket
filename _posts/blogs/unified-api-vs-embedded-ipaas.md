---
title: "Unified API vs Embedded iPaaS vs Agent Tools: Which to Pick"
description: "A unified API reads the same data from many apps, an embedded iPaaS runs flows customers set up, and agent tools let an AI act. How to pick, with one example."
date: 2026-12-30
author: Abhijeet Singh
category: "Integrations"
topic: product
image: /blogs/unified-api-vs-embedded-ipaas/cover.png
draft: false
---

Say you run a product that writes up sales calls. (It's made up, but you may recognise the week it's having.) Three customers email you:

- "Can you show my CRM contacts inside your app? We're on Salesforce." The last person who asked was on HubSpot, and the one before that was on Pipedrive.
- "After each call, add the notes to the deal in HubSpot and post a summary in Slack. Only for calls over ten minutes, though."
- "Can I just tell your assistant to move the Acme deal to the next stage?"

All three will land on your roadmap as "integrations", and before long someone is comparing a unified API vs an embedded iPaaS in a spreadsheet. Look at the emails first, because each one needs something different.

If you want to read the same kind of data from many similar apps, get a **unified API**. If customers need something to run in the background, and each wants it slightly different, get an **embedded iPaaS**. If an AI has to do something in a customer's app while they wait, get **agent tools**.

Some platforms do more than one of these. We make one of them, viaSocket, and there's a section below on when not to pick it.

## The same product, three different jobs

![Three customer requests and what serves each. "Show my CRM contacts" goes through a unified API that gives one contact format for Salesforce and HubSpot. "After each call, add notes and post a summary" goes through an embedded iPaaS that runs a flow in HubSpot and Slack. "Move the Acme deal" goes through agent tools that run one action in HubSpot.](/blogs/unified-api-vs-embedded-ipaas/three-jobs.png)

| | Unified API | Embedded iPaaS | Agent tools |
|---|---|---|---|
| What you get | One data format for a whole category of apps | Flows that run for each customer | Single actions an AI model can choose |
| What starts it | Your code | An event, a schedule or your product | The model, during a conversation |
| Who decides the details | You | Often the customer | The model, within the limits you set |
| Good at | Reading contacts, employees or invoices from many systems | "When this happens, do that" | "Do this for me now" |
| Struggles with | Anything unusual about one app or one customer | Showing live data in your own screens | Work that must happen the same way every time |

## When a unified API is the right call

Go back to the first email. Salesforce, HubSpot and Pipedrive all have contacts, and each describes them in its own way. A unified API gives you one contact format, so you build the contacts screen once.

Merge is a well-known example. Its [CRM model](https://docs.merge.dev/crm/) covers accounts, contacts, leads, opportunities, notes, tasks and a few more. If your customers use a dozen different CRMs and you mostly need the standard fields, you can stop reading here and go and try one. Writing that mapping yourself, a dozen times over, is a bad use of a quarter.

The trouble starts with the fields that aren't standard. Sales teams love custom fields, and the one your customer cares about most may be something like "Renewal risk (new)" that exists in their account and nowhere else. Unified APIs know this. Merge, for one, offers [field mapping and direct requests](https://docs.merge.dev/merge-unified/supplemental-data/overview) to the original app. Those work, but every time you use one you're back to handling that app on its own terms.

So before you sign up, take the fields your product needs and look for them in the vendor's model. If half of them need a workaround, you'd be paying for a common format you barely use.

Ask how fresh the data is, too. Some unified APIs keep a synced copy and [others fetch it live](https://unified.to/blog/embedded_ipaas_vs_unified_apis_how_to_choose_in_2026). A copy that's a few hours old is fine for a report and risky for an assistant about to change a deal.

## When an embedded iPaaS is the right call

"iPaaS" stands for integration platform as a service, which tells you almost nothing. In practice it's a system that runs multi-step jobs between apps, and "embedded" means your customers set it up inside your product.

That's the second email. Something happens (a call ends), a rule applies (over ten minutes), then two apps get updated. The next customer will want the same thing in Teams, with a different rule. You don't want to be writing `if (customer === 'acme')` for the rest of the year.

There are two common ways to hand over the details:

1. **You build the flow and customers fill in the blanks.** They pick the Slack channel and the minimum call length. Prismatic does this with a [setup wizard you design](https://prismatic.io/docs/configuration-variables).
2. **Customers build their own.** You put a flow builder inside your product and let them get on with it. Prismatic [offers this as well](https://prismatic.io/docs/embed/workflow-builder/), and so do we.

Start with the first unless customers are already asking for the second. A blank canvas looks great in a demo, but plenty of people just want a dropdown and a Save button.

Where it doesn't fit is the first email. You could move every contact into your database with scheduled flows, but you'd be rebuilding a unified API by hand.

## When agent tools are the right call

In the third email, nobody set anything up in advance. The customer typed a sentence, and your assistant has to work out which deal they mean, which stage comes next, and then change it in *their* HubSpot.

Agent tools give the model a list of things it may do, such as "search deals" and "update deal", each with a description and the inputs it needs. The platform keeps every customer's login and runs the action on the right account. If you want to see how small the code is, our [agent tools page](/documentation/agent-tools) has it for the common frameworks.

It's tempting to hand the model every action you have. OpenAI suggests [fewer than 20 functions](https://developers.openai.com/api/docs/guides/function-calling/index.html) at the start of a turn, and calls it a soft suggestion. For the call-notes product, four or five would do to begin with.

Don't ask a model to do a job that should never vary, either. If notes must reach HubSpot after every call, make that a flow. A model might skip a step one Tuesday, and you'd pay for its thinking every time. Save it for the requests you couldn't have predicted.

## What if you need two of them?

You probably will at some point. Our made-up product needs all three, and it still shouldn't buy three platforms in January.

Count the requests from the last few months and put each one under a heading: *show me data*, *do this whenever*, or *do this now*. Start with the longest list.

Then check whether that vendor covers your second list with the same customer logins. If your flows and your assistant come from different vendors, your customer has to connect HubSpot twice, and one day only one of those connections will have expired. Good luck explaining that one over email.

Several vendors now sell more than one layer. Merge has [Agent Handler](https://www.merge.dev/pricing/agent-handler), a separate product for agents. Paragon keeps [workflows for background jobs and ActionKit for immediate ones](https://useparagon.com/blog/synchronous-vs-asynchronous-integration-use-cases), agent tool calls included. That's the same split as our second and third emails.

## How the bills differ

Look at what each vendor counts before you look at the price.

Merge's Launch plan counts [linked accounts](https://www.merge.dev/pricing), meaning one customer's connection to one system. The first three are free, then it's $650 a month for up to 10 and $65 for each one after that. If your customers pay you thousands, that's easy to absorb. If they pay you $20 a month, it isn't.

Embedded iPaaS pricing is often by quote. [Paragon](https://www.useparagon.com/pricing) counts customers, and [Prismatic](https://prismatic.io/pricing/) charges a platform fee plus an amount for each integration a customer switches on. Agent tools are often counted by call, so a busy agent costs more than a quiet one, however many customers you have. That's also [how we charge](/pricing): 100,000 tool calls a month are free on every plan, and customers aren't counted.

Before a sales call, write down three numbers: how many customers will connect something, how many apps each will connect, and how many actions they'll run in a month. Then ask for a price with ten times the customers. The [embedded iPaaS comparison](/blogs/embedded-ipaas-comparison) works through an example with real plans.

## Where viaSocket fits, and where it doesn't

viaSocket covers the second and third emails. Customers connect an account once, and the same connection works for flows that run in the background, for actions your code calls and for tools you give an agent. Your customers can also [build their own flows](/documentation/embed) inside your product.

It doesn't do the first. There's no shared contact or employee format: a HubSpot action uses HubSpot's fields, and a Salesforce action uses Salesforce's. If your product lives on reading the same records from 30 HR systems, buy a unified API. We've written up [Merge vs viaSocket](/blogs/merge-vs-viasocket) and the [other unified APIs worth a look](/blogs/merge-alternative).

If your customers only ever ask for Slack, you may not need any of this yet. One integration, built well by someone on your team, is a good answer until the second and third requests turn up.

## Common questions

### Is a unified API the same as an embedded iPaaS?

No. A unified API gives your code one format for reading and writing data across similar apps. An embedded iPaaS runs multi-step jobs between apps, usually with settings your customers control.

### Can an AI agent use a unified API?

Yes, and it's handy for looking things up across many similar apps. Check how fresh the data is before the agent acts on it, and check that the change you need is covered by the shared format.

### Are agent tools the same as MCP?

MCP is one way to deliver them: a standard way for an AI app to find and call tools. You can also pass tools straight to your framework in code. [What MCP is](/blogs/what-is-model-context-protocol-mcp) explains it from the start.

*Vendor details come from their public docs and pricing pages, checked on 30 December 2026. We didn't run hands-on tests of the other products.*
