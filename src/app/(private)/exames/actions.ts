"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

export async function requestExamAction(_previous: FormState, form: FormData): Promise<FormState> {
  const workerId = text(form, "workerId");
  const kind = text(form, "kind");
  const scheduledFor = text(form, "scheduledFor");
  const examTypeIds = form.getAll("examTypeIds").map((value) => String(value));
  const result = await container().requestExam({ workerId, kind, scheduledFor, examTypeIds });
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { workerId, kind, scheduledFor, examTypeIds });
  }
  redirect(`/exames/${encodeURIComponent(result.value.id)}?pedido=1`);
}

export async function scheduleExamAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const scheduledFor = text(form, "scheduledFor");
  const result = await container().scheduleExam(examId, scheduledFor, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { scheduledFor });
  }
  redirect(`/exames/${encodeURIComponent(examId)}?agendado=1`);
}

export async function addExamItemAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const examTypeId = text(form, "examTypeId");
  const result = await container().addExamItem(examId, examTypeId, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { examTypeId });
  }
  redirect(`/exames/${encodeURIComponent(examId)}?item=1`);
}

export async function removeExamItemAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const itemId = text(form, "itemId");
  const result = await container().removeExamItem(examId, itemId, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/${encodeURIComponent(examId)}?itemRemovido=1`);
}

export async function recordExamResultAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const itemId = text(form, "itemId");
  const result = await container().recordExamResult(examId, itemId, {
    outcome: text(form, "outcome"),
    result: text(form, "result"),
    performedAt: text(form, "performedAt"),
  }, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/${encodeURIComponent(examId)}?resultado=1`);
}

export async function completeExamAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const kind = text(form, "kind");
  const result = await container().completeExam(examId, kind as "Admission" | "Periodic" | "ReturnToWork" | "JobChange" | "Dismissal" | "Occasional", {
    aptitude: text(form, "aptitude"),
    clinicalNotes: text(form, "clinicalNotes"),
    restrictions: text(form, "restrictions"),
    recommendations: text(form, "recommendations"),
    validUntil: text(form, "validUntil"),
  }, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/${encodeURIComponent(examId)}?concluido=1`);
}

export async function cancelExamAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const reason = text(form, "reason");
  const result = await container().cancelExam(examId, reason, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { reason });
  }
  redirect(`/exames/${encodeURIComponent(examId)}?cancelado=1`);
}

export async function uploadExamDocumentAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examId = text(form, "examId");
  const file = form.get("file");
  const result = await container().uploadExamDocument(examId, file instanceof File ? file : null);
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/${encodeURIComponent(examId)}?comprovativo=1`);
}
