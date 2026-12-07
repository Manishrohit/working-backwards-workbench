# Working Backwards Workbench

A free, private writing toolkit for the documents teams run on. Everything runs in the browser; nothing is uploaded.

- **Doc Linter**: flags vague words, passive voice, claims without numbers and long sentences; checks for key sections; gives a 0-100 clarity score.
- **PRFAQ Builder**: guided customer-first press release and FAQ, exported as markdown.
- **Incident Review**: timeline, 5 Whys, blameless-tone check and action items that must have an owner and date.

## Architecture
- **Frontend:** plain JS + Vite, no framework. All analysis runs in the browser.
- **Auth:** Amazon Cognito (email + password), defined in `amplify/auth/resource.ts`.
- **Data:** AppSync + DynamoDB (on-demand), one `Draft` record per tool per user with owner-only access, defined in `amplify/data/resource.ts`.
- **Hosting:** AWS Amplify Hosting, built from `amplify.yml`.
- Signed out, the app works fully offline-first and stores drafts in localStorage. Signed in, drafts also sync to your account. If you edit while drafts are loading, your edit wins; if the cloud copy differs from a non-empty local draft you are asked before it is replaced.

## Run locally
```
npm install
npm run dev          # local mode, no cloud
npx ampx sandbox     # optional: deploys a personal backend and writes amplify_outputs.json; restart dev to enable sign-in
```

## Deploy
Push to GitHub, create an Amplify app from the repo and choose the branch. Amplify reads `amplify.yml`, deploys the backend and builds the frontend.

## Cost
Hosting plus Cognito, AppSync and DynamoDB on-demand at low traffic, all inside the free tier: about $0/month. No paid AI calls, no SMS (email-only auth).

## Privacy
Without an account, drafts never leave your browser. With one, they are stored in your own owner-restricted record. Do not paste confidential material into any web tool.
