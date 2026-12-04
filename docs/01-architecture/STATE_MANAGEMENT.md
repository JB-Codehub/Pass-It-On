# State management contract
| Data | Owner | Lifecycle |
|---|---|---|
| current user, grants, memberships | TanStack Query `me` | refetch, reset on logout and revocation |
| active community UI selection | Redux Toolkit | reset on logout and unauthorized scope; never authorization |
| global UI preferences | Redux if cross-page | non-sensitive only |
| entity lists/details | TanStack Query | keys include identity, community, feature, filters |
| search/filter/sort | URL | back/forward; draft filter local |
| field values/errors | React Hook Form + Zod | reset on edit identity; clear conditional fields |
| wizard step, drawer, camera preview | local state | cancel/close/reset |
| remote mutations | TanStack Query | pending disabled, errors retained, refetch affected caches |
| transactions, moderation, badge | server | no optimistic confirmation |

Configure per-request SSR stores, avoid user-global singleton; starter client providers use useState. Query default staleTime 15s, retry false, refetch on focus; mutations retry false unless explicitly idempotent. Key factory `['resource', userId, communityId, feature, filter]`; never copy server data into Redux. On logout/scope change cancel outstanding requests and remove private cache; recheck membership on refocus and websocket events. Browser storage contains no passwords, session tokens, protected data or evidence. Safe drafts server-owned; clear private state on access loss. Forms use exact decimal string, date/time normalization and independent backend validation. Test reducers, query keys, cache invalidation, conditional forms, stale events and scope switching.
