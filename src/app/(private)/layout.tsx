import type { ReactNode } from "react";
import { AppShell } from "@/ui/app-shell";
import { logoutAction } from "../actions";
import { requireUser } from "../_lib/session";

// Tudo aqui depende da sessão do utilizador: nunca gerar no build (a configuração da API só existe em runtime).
export const dynamic = "force-dynamic";

/** Área autenticada: sem sessão válida na API, o utilizador volta ao login. */
export default async function PrivateLayout({ children }: { readonly children: ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell user={user} logoutAction={logoutAction}>
      {children}
    </AppShell>
  );
}
