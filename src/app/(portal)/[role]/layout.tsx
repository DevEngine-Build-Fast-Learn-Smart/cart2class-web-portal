import { notFound } from "next/navigation";
import { roles, type Role } from "@/types/domain";
import { getAuthenticatedContext } from "@/lib/permissions/access";
import { PortalShell } from "@/components/layout/portal-shell";

export default async function RolePortalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ role: string }>;
}) {
  const { role: inputRole } = await params;
  if (!roles.includes(inputRole as Role)) notFound();
  const role = inputRole as Role;

  const ctx = await getAuthenticatedContext();
  const currentRoles = ctx.memberships.map((m) => m.role as Role);
  const authorized =
    !ctx.unavailable &&
    Boolean(ctx.user) &&
    Boolean(ctx.profile) &&
    ctx.profile?.account_status === "active" &&
    currentRoles.includes(role);

  if (!authorized || !ctx.profile) {
    return <>{children}</>;
  }

  return (
    <PortalShell role={role} profile={ctx.profile}>
      {children}
    </PortalShell>
  );
}
