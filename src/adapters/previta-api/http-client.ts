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
  /**
   * User-Agent do browser, reenviado à API para a lista de sessões mostrar o dispositivo real
   * (sem isto a API veria o do Node). Vale também para pedidos anónimos (o login regista a sessão).
   */
  readonly userAgent?: () => Promise<string | null>;
  readonly fetch?: typeof fetch;
}

type Query = Readonly<Record<string, string | number | undefined>>;

interface RequestOptions {
  readonly query?: Query;
  readonly body?: unknown;
  readonly multipart?: boolean;
  /** Pedidos anónimos (login, refresh) não levam Authorization nem X-Tenant-Id. */
  readonly anonymous?: boolean;
  /** Versão esperada do recurso, enviada como If-Match. A API responde 412 se mudou entretanto. */
  readonly ifMatch?: number;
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

  postMultipart<T>(path: string, form: FormData, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("POST", path, { ...options, body: form, multipart: true });
  }

  putMultipart<T>(path: string, form: FormData, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("PUT", path, { ...options, body: form, multipart: true });
  }

  getFile(path: string, query?: Query): Promise<Result<{ readonly bytes: Uint8Array; readonly contentType: string; readonly fileName: string }>> {
    return this.sendFile(path, query);
  }

  patch<T>(path: string, body: unknown, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("PATCH", path, { ...options, body });
  }

  put<T>(path: string, body: unknown, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("PUT", path, { ...options, body });
  }

  /** Sem tipo, para respostas 204; com tipo, quando a API devolve o recurso actualizado (ex.: remover um item). */
  delete<T = void>(path: string, options?: Omit<RequestOptions, "body">): Promise<Result<T>> {
    return this.send<T>("DELETE", path, { ...options });
  }

  private async send<T>(method: string, path: string, request: RequestOptions): Promise<Result<T>> {
    const headers = new Headers({ Accept: "application/json, application/problem+json" });
    headers.set(CorrelationHeader, crypto.randomUUID());

    if (request.body !== undefined && !(request.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    if (request.ifMatch !== undefined) {
      headers.set("If-Match", `"${request.ifMatch}"`);
    }

    const userAgent = await this.options.userAgent?.();
    if (userAgent) {
      headers.set("User-Agent", userAgent.slice(0, 512));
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
        body: request.body === undefined ? undefined : request.body instanceof FormData ? request.body : JSON.stringify(request.body),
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

  private async sendFile(path: string, query?: Query): Promise<Result<{ readonly bytes: Uint8Array; readonly contentType: string; readonly fileName: string }>> {
    const headers = new Headers({ Accept: "*/*" });
    headers.set(CorrelationHeader, crypto.randomUUID());
    const userAgent = await this.options.userAgent?.();
    if (userAgent) headers.set("User-Agent", userAgent.slice(0, 512));
    if (this.options.credentials) {
      const [token, tenantId] = await Promise.all([
        this.options.credentials.accessToken(),
        this.options.credentials.tenantId(),
      ]);
      if (token) headers.set("Authorization", `Bearer ${token}`);
      if (tenantId) headers.set(TenantHeader, tenantId);
    }

    let response: Response;
    try {
      response = await (this.options.fetch ?? fetch)(this.url(path, query), {
        method: "GET",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      return fail(networkError(error));
    }
    if (!response.ok) return fail(await problemFrom(response));

    const bytes = new Uint8Array(await response.arrayBuffer());
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const utfName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    const plainName = disposition.match(/filename="?([^";]+)"?/i)?.[1];
    const fileName = utfName ? decodeURIComponent(utfName) : plainName ?? "comprovativo";
    return ok({
      bytes,
      contentType: response.headers.get("Content-Type") ?? "application/octet-stream",
      fileName,
    });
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
