# Working Backwards Workbench: fix your document before the review does

**Category:** #workplace-efficiency
**Live app:** [ADD YOUR AMPLIFY URL]
**Code:** [ADD YOUR GITHUB URL]

## Overview

Working Backwards Workbench is a free writing toolkit for the documents teams actually run on: narratives, customer-first product proposals (PRFAQs) and incident reviews. It has three tools in one page.

The **Doc Linter** scores a pasted document from 0 to 100 and highlights vague words, passive voice, claims with no numbers and sentences over 30 words. Click a highlight and it offers a concrete replacement, so "significantly improve conversion" becomes "raise conversion from A to B". The **PRFAQ Builder** walks you through the customer, the problem, the launch and the hard internal questions, then exports clean markdown. The **Incident Review** builder guides a timeline, a "5 Whys" chain and action items, and refuses to call a review ready until every action has an owner and a date.

Everything is analysed in your browser. Sign in with an email and your drafts also sync to your own private account, so you can start on a laptop and finish on another device.

## Why it matters and the problem it solves

Anyone who has written for a review knows the pattern. You send a draft, and the comments come back: "What is the number?", "Who owns this?", "What do you mean by 'significant'?" Each round costs the reviewer's time and yours, and the same comments repeat from document to document.

These problems are mechanical, which means a tool can catch them before a person has to. The goal is not to write for you. It is to move the cheap, repeated feedback to the moment before you hit send, so reviewers can spend their attention on the ideas.

It also helps people who get the least feedback: new joiners, people writing in a second language, and small teams with no senior editor nearby. A free tool that explains what is wrong, and offers the fix in one click, gives them the same first-pass review as everyone else. [ADD YOUR OWN ESTIMATE of time saved per review, and say clearly that it is an estimate.]

## The "aha" moment

My aha moment came while testing click-to-fix. I loaded a deliberately messy sample paragraph that scored 47. I clicked through the 13 vague words, accepting one suggested replacement each time, and watched the score climb to 77 with a running "+30 since your first check" counter. The text got visibly more specific as it improved, and the number turned the abstract advice "be specific" into a game I wanted to keep playing.

The build also had a humbling moment. A dry run showed my fix popup could keep an old button handler after it closed, so a later click could apply a stale edit and delete text from the document. The fix was small (clear the handler when the popup closes), but I only found it because I ran the whole flow end to end rather than testing each button once. Test the whole path, not the parts.

## A tip and a community resource

[REPLACE WITH THE REAL ONE YOU USED. Name the exact doc, tutorial or person. Do not invent one.]

One tip that I can stand behind from this build: keep the analysis rule-based and in the browser. It makes the app instant, private and free to run, and it forced me to be precise about what counts as a problem instead of leaning on a model to be vague on my behalf.

## How it is built

The frontend is plain JavaScript with Vite and no framework. The backend is defined with AWS Amplify Gen 2:

- **Hosting:** AWS Amplify Hosting, built from an `amplify.yml` in the repo.
- **Auth:** Amazon Cognito with email and password. I left SMS off because it adds per-message cost.
- **Data:** AWS AppSync with a DynamoDB table in on-demand mode. There is one `Draft` record per tool per user, with owner-only access, so one person can never read another person's draft.

The app is local-first. Signed out, it works completely and stores drafts in the browser. Signed in, edits save to the cloud after a short pause. If you type while your saved drafts are still loading, your newest edit wins, and the app asks before replacing a non-empty local draft with a different cloud copy.

## What I learned and would do differently

I started with a static page and no build step, then moved to Vite once I added the Amplify libraries. Next time I would start with the build step on day one and save the migration.

I deliberately left out an AI feature in this version. A "tough reviewer" that generates hard questions would be useful, but I wanted the first version to be fast, private and close to free. If I add it, I will put it behind a small rate-limited function with a daily cap so a traffic spike cannot turn into a surprise bill.

The most important lesson was about scope. Three small tools that each work fully beat one big tool that half works.

Honest limits: the rules are heuristics. They can flag a word that is fine in context, and the section check looks for keywords, not meaning. That is why every highlight lets you keep the original with one click.

## What it costs to run

The app is designed to cost close to nothing:

- **Hosting:** Amplify Hosting free tier covers a small static site and its builds at low traffic.
- **Auth:** Cognito's free tier is far above what a low-traffic app needs. No SMS is used.
- **Data:** DynamoDB on-demand charges per request, so an idle app costs nothing and a few users cost cents.
- **AI:** none in this version, so no model bill.

[ADD YOUR ACTUAL BILL after the app has run for a few days, for example "My AWS bill for the first week was $X.XX". Do not publish a number you have not seen. I also set a $5 monthly budget alert as a safety net.]

## Try it

Open the live app, click **Load sample**, and fix the highlights. It takes about 30 seconds to see the score move. [ADD YOUR URL]
