"use server";

import { container } from "@/composition/container";
import { formStateFrom } from "@/ui/form-state";
import type { ReportSendState } from "@/ui/report-send";
import { text } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

/** Envia o relatório por email (CSV em anexo) com os filtros do formulário de exportação. */
export async function sendReportAction(_previous: ReportSendState, form: FormData): Promise<ReportSendState> {
  const input = {
    report: text(form, "report"),
    companyId: text(form, "companyId"),
    from: text(form, "from"),
    to: text(form, "to"),
    status: text(form, "status"),
    recipient: text(form, "recipient"),
    emails: text(form, "emails"),
    message: text(form, "message"),
  };
  const result = await container().sendReport(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  return { sent: result.value };
}
