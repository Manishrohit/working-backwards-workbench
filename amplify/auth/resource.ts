import { defineAuth } from '@aws-amplify/backend';

/** Email + password sign-in with Cognito. No social providers, no MFA SMS (SMS costs money). */
export const auth = defineAuth({
  loginWith: { email: true },
});
