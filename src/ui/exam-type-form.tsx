"use client";

import { useActionState } from "react";
import { ExamTypeCategories, ExamTypeCategoryLabels } from "@/core/clinical/exam-type";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

export function CreateExamTypeForm({ action }: { readonly action: (previous: FormState, form: FormData) => Promise<FormState> }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="exam-type-create-form">
      <FormAlert state={state} />
      <div className="field"><label htmlFor="name">Nome do exame</label><input id="name" name="name" type="text" maxLength={120} required /></div>
      <div className="field"><label htmlFor="category">Categoria</label><select id="category" name="category" defaultValue="Clinical" required>{ExamTypeCategories.map((category) => <option key={category} value={category}>{ExamTypeCategoryLabels[category]}</option>)}</select></div>
      <SubmitButton pendingLabel="A adicionar…">Adicionar ao catálogo</SubmitButton>
    </form>
  );
}
