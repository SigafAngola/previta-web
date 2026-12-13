import { appError, ErrorCodes, type AppError, type FieldErrors } from "@/core/shared/errors";
import { fail, ok, type Result } from "@/core/shared/result";

/** Credenciais de cada pedido. Vêm da sessão guardada em cookies (ver composition/container.ts). */
export interface RequestCredentials {
  accessToken(): Promise<string | null>;
  tenantId(): Promise<string | null>;
}

export interface PrevitaHttpClientOptions {
  /** URL base da API, sem /api/v1 (ex.: http://localhost:8080). */
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly credentials?: RequestCredentials;
  readonly fetch?: typeof fetch;
}

type Query = Readonly<Record<string, string | number | undefined>>;

interface RequestOptions {
  readonly query?: Query;
  readonly body?: unknown;
  /** Pedidos anónimos (login, refresh) não levam Authorization nem X-Tenant-Id. */
  readonly anonymous?: boolean;
}

/** Corpo application/problem+json da API (RFC 9457, ADR-016). */
interface ProblemDetails {
  readonly title?: string;
  readonly detail?: string;
  readonly status?: number;
  readonly code?: string;
  readonly traceId?: string;
  readonly errors?: FieldErrors;
}

export const TenantHeader = "X-Tenant-Id";
export const CorrelationHeader = "X-Correlation-Id";

/**
 * Cliente HTTP da PREVITA API. Traduz respostas de erro em AppError pelo `code`, nunca pelo texto,
 * e falhas de rede ou timeout em códigos CLIENT.*. Não conhece React nem Next.js.
 */
export class PrevitaHttpClient {
  private readonly baseUrl: string;

  constructor(private readonly options: PrevitaHttpClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
  }

  get<T>(path: string, query?: Query): Promise<Result<T>> {
    return this.send<T>("GET", path, { query });
  }

  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("POST", path, { ...options, body });
  }

  delete(path: string): Promise<Result<void>> {
    return this.send<void>("DELETE", path, {});
  }

  private async send<T>(method: string, path: string, request: RequestOptions): Promise<Result<T>> {
    const headers = new Headers({ Accept: "application/json, application/problem+json" });
    headers.set(CorrelationHeader, crypto.randomUUID());

    if (request.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    if (!request.anonymous && this.options.credentials) {
      const [token, tenantId] = await Promise.all([
        this.options.credentials.accessToken(),
        this.options.credentials.tenantId(),
      ]);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      if (tenantId) {
        headers.set(TenantHeader, tenantId);
      }
    }

    let response: Response;
    try {
      response = await (this.options.fetch ?? fetch)(this.url(path, request.query), {
        method,
        headers,
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
        cache: "no-store",
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      return fail(networkError(error));
    }

    if (response.ok) {
      return this.success<T>(response);
    }
    return fail(await problemFrom(response));
  }

  private url(path: string, query?: Query): string {
    const url = new URL(`${this.baseUrl}/api/v1${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
    return url.toString();
  }

  private async success<T>(response: Response): Promise<Result<T>> {
    if (response.status === 204) {
      return ok(undefined as T);
    }
    try {
      return ok((await response.json()) as T);
    } catch {
      return fail(appError(ErrorCodes.UnexpectedResponse, "A API devolveu uma resposta ilegível.", { status: response.status }));
    }
  }
}

function networkError(error: unknown): AppError {
  const name = error instanceof Error ? error.name : "";
  return name === "TimeoutError" || name === "AbortError"
    ? appError(ErrorCodes.Timeout, "A API demorou demasiado a responder.")
    : appError(ErrorCodes.Network, "Não foi possível contactar a API.");
}

async function problemFrom(response: Response): Promise<AppError> {
  let problem: ProblemDetails = {};
  try {
    problem = (await response.json()) as ProblemDetails;
  } catch {
    // Sem corpo (ex.: proxy à frente da API): fica só o estado HTTP.
  }

  return appError(problem.code ?? `HTTP.${response.status}`, problem.detail ?? problem.title ?? response.statusText, {
    status: response.status,
    fieldErrors: problem.errors,
    traceId: problem.traceId,
  });
}
