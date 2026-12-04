# Roles and scoped permissions
| Actor | Access |
|---|---|
| Guest | landing, login, valid invitation registration only |
| Pending member | account security, membership status/support; no private feed |
| Resident | approved community feed, own drafts, category suggestions, own conversations/deals, report |
| Super Admin | create/list/update/suspend/archive communities; assign/list/edit/suspend/revoke staff, oversight, audit |
| Community Admin | authorized community only: resident/invite approval, categories, services, listing moderation, assign verifier, approve/revoke badge, support |
| Product Verifier | assigned inspection and seller-approved contact only; never own listing; submit findings, no final badge in MVP |
| Broker Verifier | separately scoped authorized intake, consent and draft submission; no publish authority |
| Moderator | assigned review recommendation only, no unrestricted private data |
| External provider | no MVP account; enquiry handler mediates |

Roles attach to user identities; community membership is separate. Tenant/owner/household are resident types, buyer/seller are per deal. Derive actor from session, scope from authorized resource, never trust UI role or client actorId. Current grant checked per request; suspend/revoke invalidates access immediately. Deny by default; platform role cannot impersonate buyer/seller. Privacy masking is not authorization. Multiple people may share a unit; flag collision, never automatically reject solely by unit.
