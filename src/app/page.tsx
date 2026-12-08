import { redirect } from "next/navigation";
import { getInstalledOwner, getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  const installed = await getInstalledOwner();
  redirect(installed ? "/entrar" : "/bienvenida");
}
