// Shared by queries where the listing is aliased as l.
export const activeSeller = `EXISTS(SELECT FROM users seller WHERE seller.id=l.seller_id AND seller.status='ACTIVE')
 AND (CASE WHEN l.staff_sale THEN EXISTS(
   SELECT FROM user_role_assignments grant_row WHERE grant_row.user_id=l.seller_id
   AND grant_row.revoked_at IS NULL AND grant_row.suspended_at IS NULL
   AND (grant_row.role_code='SUPER_ADMIN' OR (grant_row.role_code='COMMUNITY_ADMIN' AND grant_row.community_id=l.community_id))
 ) ELSE EXISTS(
   SELECT FROM community_memberships member WHERE member.user_id=l.seller_id
   AND member.community_id=l.community_id AND member.status='APPROVED'
 ) END)`;
