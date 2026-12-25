import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import { WatchFrame } from "@/components/watch/WatchFrame";

const ALLOWED_WATCH_ROLES = new Set([
  "REFEREE",
  "UMPIRE",
  "ADMIN",
  "HOST",
  "MARSHALL",
  "MARSHAL",
]);

export default async function WatchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get("auth_token")?.value;
  const payload = token ? await verifyToken(token) : null;
  if (!payload?.sub) {
    redirect("/login?redirect=/watch");
  }

  const isAllowed = (payload.roles || []).some((role) =>
    ALLOWED_WATCH_ROLES.has(role.toUpperCase())
  );
  if (!isAllowed) {
    redirect("/app?error=forbidden");
  }

  return <WatchFrame>{children}</WatchFrame>;
}
