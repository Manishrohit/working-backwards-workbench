# Deploy checklist (do these yourself; they need your AWS and GitHub accounts)

## 0. Before anything
- Read the official Rules (live Dec 7). Amazon and AWS employees are excluded.
- Never put confidential or internal documents in the app, the demo video or the article.

## 1. Install the Amplify skill in the AWS Agent Toolkit (required proof)
Follow the contest page / Agent Toolkit docs, then capture a screenshot or short clip showing the Amplify skill installed. Save it as `proof-agent-toolkit.png` and include it in the submission.

## 2. GitHub repo
```
cd wb-workbench
git init
git add .
git commit -m "Working Backwards Workbench"
git branch -M main
git remote add origin https://github.com/<you>/working-backwards-workbench.git
git push -u origin main
```
`node_modules`, `dist` and `amplify_outputs.json` are already git-ignored. Before pushing, run `npm install` once so a `package-lock.json` exists (bun.lock is also fine if you prefer; then change `npm install` in `amplify.yml`).

## 3. Test the backend on your machine (optional but recommended)
```
npm install
npx ampx sandbox
npm run dev
```
Sign up with a real email, confirm the code, type in a tool, wait for "Saved to cloud", sign out and back in on another browser: the draft should return.

## 4. Deploy on Amplify
1. AWS console > Amplify > Create new app > GitHub > pick the repo and `main`.
2. Amplify detects `amplify.yml`. Accept it and deploy.
3. Open the generated `https://main.<id>.amplifyapp.com` URL in a private window. This is your required public URL.
4. In Cognito, check the user pool exists and email sign-up works from the live URL.

## 5. Cost guard
- AWS Billing > Budgets: create a $5 monthly budget with an email alert.
- Leave MFA via SMS off. No Bedrock calls are made in this version.

## 6. Submission pack
| Item | Where |
|---|---|
| Agent Toolkit proof | step 1 screenshot |
| Live URL | step 4 |
| GitHub repo + README | step 2 |
| Demo video < 3 min | script in `SUBMISSION.md` |
| Article 500+ words | draft in `SUBMISSION.md` |
| Category tag | #workplace-efficiency |
