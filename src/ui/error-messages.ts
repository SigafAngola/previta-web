import type { AppError } from "@/core/shared/errors";

// Mensagens para o utilizador, por código estável da API (docs/api/error-codes.md). Sem código conhecido, usa-se o texto da API.
const messages: Readonly<Record<string, string>> = {
  "VALIDATION.FAILED": "Corrija os campos assinalados.",
  "AUTH.INVALID_CREDENTIALS": "Email ou password incorrectos.",
  "AUTH.UNAUTHENTICATED": "A sessão terminou. Entre novamente.",
  "AUTH.SESSION_REVOKED": "A sessão foi terminada. Entre novamente.",
  "AUTH.INVALID_REFRESH_TOKEN": "A sessão expirou. Entre novamente.",
  "AUTH.FORBIDDEN": "Não tem permissão para esta operação.",
  "TENANT.REQUIRED": "Escolha a organização com que quer trabalhar.",
  "TENANT.NOT_MEMBER": "Já não pertence a esta organização.",
  "TENANT.INACTIVE": "Esta organização está suspensa.",
  "REQUEST.RATE_LIMITED": "Demasiadas tentativas. Aguarde um minuto e tente de novo.",
  "IDENTITY.MEMBERSHIP.EXISTS": "Esta pessoa já é membro da organização.",
  "IDENTITY.MEMBERSHIP.UNKNOWN_ROLE": "Um dos papéis escolhidos não existe.",
  "ORG.COMPANY.TAX_NUMBER_TAKEN": "Já existe uma empresa com este NIF.",
  "ORG.COMPANY.NOT_FOUND": "Empresa não encontrada.",
  "PLATFORM.TENANT.CODE_TAKEN": "Já existe uma organização com este código.",
  "PLATFORM.TENANT.NOT_FOUND": "Organização não encontrada.",
  "IDENTITY.SESSION.NOT_FOUND": "Sessão não encontrada.",
  "SERVER.UNEXPECTED": "Ocorreu um erro inesperado na API.",
  "CLIENT.NETWORK": "Não foi possível contactar o servidor. Verifique a ligação e tente de novo.",
  "CLIENT.TIMEOUT": "O servidor demorou demasiado a responder. Tente de novo.",
  "CLIENT.UNEXPECTED_RESPONSE": "O servidor devolveu uma resposta inesperada.",
};

export function errorMessage(error: Pick<AppError, "code" | "message">): string {
  return messages[error.code] ?? (error.message || "Ocorreu um erro.");
}
