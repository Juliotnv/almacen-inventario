import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { negocioDe, requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [negocio] = await db
    .select({ logoImage: users.logoImage })
    .from(users)
    .where(eq(users.id, negocioDe(user)))
    .limit(1);

  return (
    <AppShell businessName={user.businessName} userName={user.name}
      role={user.role}
      logo={negocio?.logoImage ?? null}>
      {children}
    </AppShell>
  );
}
