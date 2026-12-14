import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

/** Versão da tabela de preços da plataforma: adesão anual e valor anual por colaborador. */
export interface BillingPrice {
  readonly id: string;
  readonly annualAdhesionFee: number;
  readonly pricePerEmployee: number;
  readonly currency: string;
  readonly effectiveFrom: Date;
  readonly notes: string;
  readonly createdAt: Date;
}

export interface NewBillingPrice {
  readonly annualAdhesionFee: string;
  readonly pricePerEmployee: string;
  readonly notes: string;
}

export const PriceNotesMaxLength = 500;

function amount(raw: string): number {
  const value = raw.trim().replace(/\s/g, "").replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(value) ? Number(value) : Number.NaN;
}

export function validateNewBillingPrice(input: NewBillingPrice): FieldErrors | null {
  const adhesion = amount(input.annualAdhesionFee);
  const perEmployee = amount(input.pricePerEmployee);
  const errors = new FieldErrorsBuilder()
    .check(Number.isFinite(adhesion) && adhesion >= 0, "annualAdhesionFee", "Indique a adesão anual em Kz (ex.: 200000).")
    .check(Number.isFinite(perEmployee) && perEmployee > 0, "pricePerEmployee", "Indique o valor anual por colaborador em Kz (ex.: 1500).")
    .check(input.notes.trim().length <= PriceNotesMaxLength, "notes", `As notas têm no máximo ${PriceNotesMaxLength} caracteres.`);
  return errors.hasErrors ? errors.build() : null;
}

/** Porta para a tabela de preços (só equipa PREVITA: platform.billing.manage). */
export interface PricingRepository {
  list(query: PageQuery): Promise<Result<Page<BillingPrice>>>;
  create(price: { annualAdhesionFee: number; pricePerEmployee: number; notes: string }): Promise<Result<BillingPrice>>;
}

export function makeListPrices(deps: { pricing: PricingRepository }) {
  return (query: PageQuery) => deps.pricing.list(query);
}

/** Nova versão da tabela: aplica-se às adesões emitidas a partir de agora; as já emitidas não mudam. */
export function makeSetPrice(deps: { pricing: PricingRepository }) {
  return async (input: NewBillingPrice): Promise<Result<BillingPrice>> => {
    const invalid = validateNewBillingPrice(input);
    return invalid
      ? fail(validationError(invalid))
      : deps.pricing.create({ annualAdhesionFee: amount(input.annualAdhesionFee), pricePerEmployee: amount(input.pricePerEmployee), notes: input.notes.trim() });
  };
}
