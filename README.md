# Working Backwards Workbench

A free, private writing toolkit for the documents teams run on. Everything runs in your browser; nothing is uploaded.

**Live:** https://working-backwards-workbench.amplify.app/

- **Doc Linter**: flags vague words, passive voice, claims without numbers and long sentences; checks for key sections; gives a 0-100 clarity score. Click a highlight to apply a suggested fix.
- **PRFAQ Builder**: guided customer-first press release and FAQ, exported as markdown.
- **Incident Review**: timeline, 5 Whys, a blameless-tone check, and action items that must have an owner and date.

## How it works
- Plain JavaScript + Vite, no framework. All analysis is rule-based and runs client-side, so it is instant and works offline after first load.
- Drafts are saved in the browser's localStorage only. There is no account and no server-side storage.
- Hosted on AWS Amplify Hosting.

## Run locally
```
npm install
npm run dev
```

## Cost
Static hosting only, inside the Amplify free tier: about $0/month. No AI calls, no database.

## Optional cloud sync (not deployed)
The `amplify/` folder defines an Amplify Gen 2 backend (Cognito email sign-in plus a DynamoDB `Draft` model with owner-only access) and `src/cloud.js` can sync drafts to it. The live site does not use it: it activates only when an `amplify_outputs.json` from a deployed backend is present. It has not been deployed or tested end to end.

## Privacy
Do not paste confidential material into any web tool.
