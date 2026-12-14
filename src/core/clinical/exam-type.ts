import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

export type ExamTypeCategory = "Laboratory" | "Imaging" | "Functional" | "Clinical" | "Other";
export const ExamTypeCategories: readonly ExamTypeCategory[] = ["Clinical", "Laboratory", "Imaging", "Functional", "Other"];

export const ExamTypeCategoryLabels: Readonly<Record<ExamTypeCategory, string>> = {
  Clinical: "Clínico",
  Laboratory: "Laboratório",
  Imaging: "Imagiologia",
  Functional: "Funcional",
  Other: "Outro",
};

export type ExamTypeStatus = "Active" | "Inactive";
export const ExamTypeStatuses: readonly ExamTypeStatus[] = ["Active", "Inactive"];
export const ExamTypeSortFields = ["name", "category", "createdAt"] as const;

/** Exame do catálogo da organização (audiometria, espirometria, ...). Inactivo = já não se pode pedir. */
export interface ExamType {
  readonly id: string;
  readonly name: string;
  readonly category: ExamTypeCategory;
  readonly status: ExamTypeStatus;
  readonly createdAt: Date;
  readonly version: number;
}

export interface ExamTypeInput {
  readonly name: string;
  readonly category: string;
}

// Mesmo limite que a API (ExamType.NameMaxLength).
export const ExamTypeNameMaxLength = 120;

export function isExamTypeCategory(value: string): value is ExamTypeCategory {
  return (ExamTypeCategories as readonly string[]).includes(value);
}

export function validateExamType(input: ExamTypeInput): FieldErrors | null {
  const name = input.name.trim();
  const errors = new FieldErrorsBuilder()
    .check(name.length > 0 && name.length <= ExamTypeNameMaxLength, "name", `O nome é obrigatório e tem no máximo ${ExamTypeNameMaxLength} caracteres.`)
    .check(isExamTypeCategory(input.category), "category", "Escolha a categoria.");
  return errors.hasErrors ? errors.build() : null;
}

export interface ExamTypeListQuery extends PageQuery {
  readonly status?: ExamTypeStatus;
  readonly category?: ExamTypeCategory;
}

/** Porta para /clinical/exam-types. Ler exige clinical.exams.read; alterar, clinical.catalog.manage. */
export interface ExamTypeRepository {
  list(query: ExamTypeListQuery): Promise<Result<Page<ExamType>>>;
  create(input: ExamTypeInput): Promise<Result<ExamType>>;
  update(id: string, input: ExamTypeInput, expectedVersion?: number): Promise<Result<ExamType>>;
  deactivate(id: string, expectedVersion?: number): Promise<Result<ExamType>>;
  activate(id: string, expectedVersion?: number): Promise<Result<ExamType>>;
  /** Acrescenta os exames base que ainda não existam; devolve quantos foram criados. */
  loadDefaults(): Promise<Result<number>>;
}

const normalized = (input: ExamTypeInput): ExamTypeInput => ({ name: input.name.trim(), category: input.category });

export function makeListExamTypes(deps: { examTypes: ExamTypeRepository }) {
  return (query: ExamTypeListQuery) => deps.examTypes.list(query);
}

export function makeCreateExamType(deps: { examTypes: ExamTypeRepository }) {
  return async (input: ExamTypeInput): Promise<Result<ExamType>> => {
    const invalid = validateExamType(input);
    return invalid ? fail(validationError(invalid)) : deps.examTypes.create(normalized(input));
  };
}

export function makeUpdateExamType(deps: { examTypes: ExamTypeRepository }) {
  return async (id: string, input: ExamTypeInput, expectedVersion?: number): Promise<Result<ExamType>> => {
    const invalid = validateExamType(input);
    return invalid ? fail(validationError(invalid)) : deps.examTypes.update(id, normalized(input), expectedVersion);
  };
}

export function makeSetExamTypeActive(deps: { examTypes: ExamTypeRepository }) {
  return (id: string, active: boolean, expectedVersion?: number): Promise<Result<ExamType>> =>
    active ? deps.examTypes.activate(id, expectedVersion) : deps.examTypes.deactivate(id, expectedVersion);
}

export function makeLoadDefaultExamTypes(deps: { examTypes: ExamTypeRepository }) {
  return () => deps.examTypes.loadDefaults();
}
