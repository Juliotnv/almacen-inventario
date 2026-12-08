import { redirect } from "next/navigation";
import { getInstalledOwner, getSessionUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSessionUser();
  if (session) {
    redirect(
      session.role === "admin"
        ? "/actividad"
        : session.role === "jefe"
          ? "/dashboard"
          : "/ventas/nueva",
    );
  }

  const owner = await getInstalledOwner();
  if (!owner) redirect("/bienvenida");

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <LoginForm businessName={owner.businessName} />
      </div>
    </div>
  );
}
