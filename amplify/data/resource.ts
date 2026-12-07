import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * One Draft record per tool per user (kind = 'lint' | 'prfaq' | 'incident').
 * Owner-based auth: a signed-in user can only read and write their own drafts.
 * DynamoDB is on-demand (pay per request), so an idle app costs nothing.
 */
const schema = a.schema({
  Draft: a
    .model({
      kind: a.string().required(),
      content: a.string().required(),
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
