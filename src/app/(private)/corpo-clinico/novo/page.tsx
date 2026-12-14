import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { RegisterClinicalProfessionalForm } from "@/ui/clinical-staff-form";
import { PageHeader } from "@/ui/listing";
import { requireUser } from "../../../_lib/session";
import { registerClinicalProfessionalAction } from "./actions";

export const metadata: Metadata = { title: "Registar profissional" };

export default async function NewClinicalProfessionalPage() {
  const user = await requireUser();
  if (!can(user, Permissions.ClinicalStaffManage)) {
    redirect("/corpo-clinico");
  }

  return (
    <>
      <PageHeader
        title="Registar profissional"
        description="Crie a conta de um médico, enfermeiro ou técnico de laboratório e registe a cédula profissional. Recebe um email de boas-vindas."
        actions={<Link href="/corpo-clinico" className="button">Voltar</Link>}
      />
      <section className="card">
        <RegisterClinicalProfessionalForm action={registerClinicalProfessionalAction} />
      </section>
    </>
  );
}
