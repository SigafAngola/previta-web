/**
 * Configuração do servidor, lida das variáveis de ambiente (.env.local em desenvolvimento; ver .env.example).
 * Só PUBLIC_REGISTRATION_ENABLED tem valor por omissão (false); qualquer outra em falta faz o pedido falhar com uma mensagem clara.
 * Sem "server-only" porque o proxy também a usa; o browser nunca a importa (regra no eslint.config.mjs).
 */
export interface AppConfig {
  /** URL base da PREVITA API, sem /api/v1. Só o servidor Next.js a chama; o browser nunca. */
  readonly apiUrl: string;
  readonly apiTimeoutMs: number;
  /** Serviço público de consulta de identificação angolana; usado exclusivamente no servidor. */
  readonly angolaIdentityApiUrl: string;
  /** true em produção (HTTPS). false só em desenvolvimento local em http://localhost. */
  readonly secureCookies: boolean;
  /**
   * Mostra "Criar organização" (registo público: quem se regista fica ADMIN). Tem de coincidir com
   * PUBLIC_REGISTRATION_ENABLED da API. É a única variável opcional: ausente = desligado.
   */
  readonly publicRegistration: boolean;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Defina ${name} no ambiente (ver .env.example).`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  const apiUrl = required("PREVITA_API_URL");
  if (!URL.canParse(apiUrl)) {
    throw new Error("PREVITA_API_URL tem de ser um URL absoluto (ex.: http://localhost:8080).");
  }

  const timeout = Number.parseInt(required("PREVITA_API_TIMEOUT_MS"), 10);
  if (!Number.isFinite(timeout) || timeout < 1000 || timeout > 120_000) {
    throw new Error("PREVITA_API_TIMEOUT_MS tem de estar entre 1000 e 120000.");
  }

  const secure = required("SESSION_COOKIE_SECURE");
  if (secure !== "true" && secure !== "false") {
    throw new Error("SESSION_COOKIE_SECURE tem de ser true ou false.");
  }

  const registration = process.env.PUBLIC_REGISTRATION_ENABLED?.trim() || "false";
  if (registration !== "true" && registration !== "false") {
    throw new Error("PUBLIC_REGISTRATION_ENABLED tem de ser true ou false.");
  }

  const angolaIdentityApiUrl = process.env.BAIKAPAY_IDENTITY_API_URL?.trim() || "https://identidade.baikapay.tech";
  if (!URL.canParse(angolaIdentityApiUrl) || new URL(angolaIdentityApiUrl).protocol !== "https:") {
    throw new Error("BAIKAPAY_IDENTITY_API_URL tem de ser um URL HTTPS absoluto.");
  }

  return { apiUrl, apiTimeoutMs: timeout, angolaIdentityApiUrl, secureCookies: secure === "true", publicRegistration: registration === "true" };
}
