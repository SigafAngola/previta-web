import "server-only";
import { appError, ErrorCodes } from "@/core/shared/errors";
import { fail, ok, type Result } from "@/core/shared/result";
import type { AngolaIdentityRecord } from "@/core/identity/angola-identity";

const TimeoutMs = 15_000;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function mapIdentityResponse(payload: unknown): AngolaIdentityRecord | null {
  const dto = record(payload);
  const owner = record(dto.proprietario);
  const result: AngolaIdentityRecord = {
    nif: text(dto.nif),
    name: text(dto.nome),
    companyName: text(dto.empresa),
    birthDate: text(dto.dataNascimento),
    address: text(dto.endereco),
    phone: text(dto.telefone),
    email: text(dto.email),
    activityStatus: text(dto.estadoAtividade),
    taxpayerType: text(dto.tipoContribuinte),
    ownerName: text(owner.nome),
    ownerBirthDate: text(owner.dataNascimento),
    ownerAddress: text(owner.endereco),
  };
  return result.name || result.companyName ? result : null;
}

export async function lookupAngolaIdentity(identifier: string, baseUrl: string): Promise<Result<AngolaIdentityRecord>> {
  const value = identifier.trim().toUpperCase();
  if (!/^[A-Z0-9.-]{5,30}$/.test(value)) {
    return fail(appError(ErrorCodes.ValidationFailed, "Indique um NIF ou BI válido.", { status: 400 }));
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, "")}/consultar/${encodeURIComponent(value)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TimeoutMs),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return fail(appError(timedOut ? ErrorCodes.Timeout : ErrorCodes.Network, timedOut
      ? "A consulta de identificação demorou demasiado. Tente novamente."
      : "Não foi possível contactar o serviço de identificação."));
  }

  if (!response.ok) {
    const message = response.status === 404
      ? "Não foram encontrados dados para este NIF ou BI."
      : response.status === 429
        ? "O serviço de identificação recebeu demasiadas consultas. Aguarde e tente novamente."
        : "O serviço de identificação não conseguiu concluir a consulta.";
    return fail(appError(`IDENTITY_LOOKUP.HTTP_${response.status}`, message, { status: response.status }));
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return fail(appError(ErrorCodes.UnexpectedResponse, "O serviço de identificação devolveu uma resposta inválida.", { status: response.status }));
  }

  const identity = mapIdentityResponse(payload);
  return identity
    ? ok(identity)
    : fail(appError("IDENTITY_LOOKUP.NOT_FOUND", "Não foram encontrados dados para este NIF ou BI.", { status: 404 }));
}
