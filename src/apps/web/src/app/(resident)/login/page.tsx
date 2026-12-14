import { LoginForm } from "../../../features/identity/login-form";
import { safeLandingReturn } from "../../../features/landing/sections";
import { safeNotificationReturn } from "../../../features/identity/notification-return";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <LoginForm
      returnTo={safeLandingReturn(returnTo)}
      notificationReturn={safeNotificationReturn(returnTo)}
    />
  );
}
