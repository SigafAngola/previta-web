"use client";

import { useActionState } from "react";
import { PriceNotesMaxLength } from "@/core/platform/pricing";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { setPriceAction } from "./actions";

export function PriceForm() {
  const [state, action] = useActionState(setPriceAction, initialFormState);

  return (
    <form action={action} className="form" noValidate>
      <FormAlert state={state} />
      <Field name="annualAdhesionFee" label="Adesão anual (Kz)" state={state} required inputMode="numeric" placeholder="200000" />
      <Field name="pricePerEmployee" label="Valor anual por colaborador (Kz)" state={state} required inputMode="numeric" placeholder="1500" />
      <Field name="notes" label="Notas" state={state} maxLength={PriceNotesMaxLength} hint="Opcional: motivo ou referência da alteração." />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Definir preços</SubmitButton>
      </div>
    </form>
  );
}
