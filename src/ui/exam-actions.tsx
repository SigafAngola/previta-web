"use client";

import { useActionState } from "react";
import type { Exam, ExamItem } from "@/core/clinical/exam";
import type { ExamType } from "@/core/clinical/exam-type";
import { Aptitudes, AptitudeLabels, RecordableOutcomes } from "@/core/clinical/exam";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

type Action = (previous: FormState, form: FormData) => Promise<FormState>;

export function ScheduleExamForm({ action, exam }: { readonly action: Action; readonly exam: Exam }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-action-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <div className="field"><label htmlFor="scheduledFor">Data e hora</label><input id="scheduledFor" name="scheduledFor" type="datetime-local" defaultValue={exam.scheduledFor ? exam.scheduledFor.toISOString().slice(0, 16) : ""} required /></div>
      <SubmitButton pendingLabel="A agendar…">{exam.scheduledFor ? "Remarcar" : "Agendar"}</SubmitButton>
    </form>
  );
}

export function AddExamItemForm({ action, exam, examTypes }: { readonly action: Action; readonly exam: Exam; readonly examTypes: readonly ExamType[] }) {
  const [state, formAction] = useActionState(action, initialFormState);
  const available = examTypes.filter((type) => type.status === "Active" && !exam.items.some((item) => item.examTypeId === type.id));
  return (
    <form action={formAction} className="exam-action-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <div className="field"><label htmlFor="examTypeId">Exame complementar</label><select id="examTypeId" name="examTypeId" required defaultValue=""><option value="">Seleccione</option>{available.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select></div>
      <SubmitButton pendingLabel="A acrescentar…" tone="default">Acrescentar</SubmitButton>
    </form>
  );
}

export function RemoveExamItemForm({ action, exam, item }: { readonly action: Action; readonly exam: Exam; readonly item: ExamItem }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction}>
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="itemId" value={item.id} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <SubmitButton pendingLabel="A remover…" tone="danger">Remover</SubmitButton>
    </form>
  );
}

export function RecordExamResultForm({ action, exam, item }: { readonly action: Action; readonly exam: Exam; readonly item: ExamItem }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-action-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="itemId" value={item.id} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <div className="field"><label htmlFor={`outcome-${item.id}`}>Resultado</label><select id={`outcome-${item.id}`} name="outcome" defaultValue="Normal" required>{RecordableOutcomes.map((outcome) => <option key={outcome} value={outcome}>{outcome === "Normal" ? "Normal" : "Alterado"}</option>)}</select></div>
      <div className="field"><label htmlFor={`result-${item.id}`}>Nota do resultado</label><input id={`result-${item.id}`} name="result" type="text" maxLength={2000} /></div>
      <div className="field"><label htmlFor={`performedAt-${item.id}`}>Realizado em</label><input id={`performedAt-${item.id}`} name="performedAt" type="datetime-local" /></div>
      <SubmitButton pendingLabel="A guardar…">Guardar resultado</SubmitButton>
    </form>
  );
}

export function CompleteExamForm({ action, exam }: { readonly action: Action; readonly exam: Exam }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-action-form exam-complete-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="kind" value={exam.kind} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <div className="field"><label htmlFor="aptitude">Aptidão</label><select id="aptitude" name="aptitude" required defaultValue=""><option value="">Seleccione</option>{Aptitudes.map((aptitude) => <option key={aptitude} value={aptitude}>{AptitudeLabels[aptitude]}</option>)}</select></div>
      <div className="field"><label htmlFor="validUntil">Validade da aptidão</label><input id="validUntil" name="validUntil" type="date" /></div>
      <div className="field exam-full-row"><label htmlFor="clinicalNotes">Notas clínicas</label><textarea id="clinicalNotes" name="clinicalNotes" rows={3} /></div>
      <div className="field exam-full-row"><label htmlFor="restrictions">Restrições</label><textarea id="restrictions" name="restrictions" rows={2} /></div>
      <div className="field exam-full-row"><label htmlFor="recommendations">Recomendações</label><textarea id="recommendations" name="recommendations" rows={2} /></div>
      <SubmitButton pendingLabel="A concluir…">Emitir ficha de aptidão</SubmitButton>
    </form>
  );
}

export function CancelExamForm({ action, exam }: { readonly action: Action; readonly exam: Exam }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-action-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <input type="hidden" name="version" value={String(exam.version)} />
      <div className="field"><label htmlFor="reason">Motivo do cancelamento</label><input id="reason" name="reason" type="text" maxLength={500} required /></div>
      <SubmitButton pendingLabel="A cancelar…" tone="danger">Cancelar exame</SubmitButton>
    </form>
  );
}

export function UploadExamDocumentForm({ action, exam }: { readonly action: Action; readonly exam: Exam }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-action-form">
      <FormAlert state={state} />
      <input type="hidden" name="examId" value={exam.id} />
      <div className="field">
        <label htmlFor="exam-document">{exam.document ? "Substituir o comprovativo" : "Ficheiro do comprovativo"}</label>
        <input id="exam-document" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" required />
        <p className="field-hint">Ficha de aptidão assinada ou relatório do exame. PDF, PNG ou JPEG, até 10 MB.</p>
      </div>
      <SubmitButton pendingLabel="A carregar…">{exam.document ? "Substituir" : "Carregar comprovativo"}</SubmitButton>
    </form>
  );
}
