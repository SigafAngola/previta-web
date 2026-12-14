import { describe, expect, it, vi } from "vitest";
import { sessionState, validateMemberAccess, validateNewMember, type AuthTokens, type CurrentUser } from "@/core/identity/domain";
import type { AuthGateway, SessionStore } from "@/core/identity/ports";
import { makeChangePassword, makeLogin, makeLogout, makeRegister, makeRenewSession, makeSelectTenant } from "@/core/identity/use-cases";
import { appError } from "@/core/shared/errors";
import { fail, ok } from "@/core/shared/result";

const now = new Date("2026-12-13T10:00:00Z");
const minutes = (n: number) => new Date(now.getTime() + n * 60_000);

const tokens = (accessInMinutes: number, refreshInMinutes = 60 * 24): AuthTokens => ({
  accessToken: "at",
  accessTokenExpiresAt: minutes(accessInMinutes),
  refreshToken: "rt",
  refreshTokenExpiresAt: minutes(refreshInMinutes),
  sessionId: "sid",
});

const user = (memberships: string[], activeTenantId: string | null = null): CurrentUser => ({
  id: "u1",
  email: "ana@previta.ao",
  displayName: "Ana",
  activeTenantId,
  permissions: [],
  memberships: memberships.map((tenantId, i) => ({
    membershipId: `m${i}`,
    tenantId,
    tenantName: `Organização ${i + 1}`,
    tenantCode: `org-${i + 1}`,
    tenantStatus: "Active",
    roles: ["OCCUPATIONAL_TECHNICIAN"],
    companyScope: [],
  })),
});

function fakeAuth(overrides: Partial<AuthGateway> = {}): AuthGateway {
  return {
    login: vi.fn(async () => ok(tokens(10))),
    register: vi.fn(async () => ok(tokens(10))),
    refresh: vi.fn(async () => ok(tokens(10))),
    logout: vi.fn(async () => ok(undefined)),
    logoutAll: vi.fn(async () => ok(undefined)),
    currentUser: vi.fn(async () => ok(user(["t1"]))),
    sessions: vi.fn(async () => ok([])),
    revokeSession: vi.fn(async () => ok(undefined)),
    changePassword: vi.fn(async () => ok(undefined)),
    ...overrides,
  };
}

function memorySession(
  initial: AuthTokens | null = null,
): SessionStore & { tenant: string | null; saved: AuthTokens | null; persistent: boolean | undefined } {
  const store = {
    saved: initial,
    tenant: null as string | null,
    persistent: undefined as boolean | undefined,
    tokens: async () => store.saved,
    save: async (t: AuthTokens, options?: { readonly persistent?: boolean }) => void ((store.saved = t), (store.persistent = options?.persistent)),
    clear: async () => void ((store.saved = null), (store.tenant = null)),
    activeTenantId: async () => store.tenant,
    setActiveTenantId: async (id: string | null) => void (store.tenant = id),
  };
  return store;
}

describe("sessionState", () => {
  it("usa o token enquanto falta mais de um minuto", () => expect(sessionState(tokens(5), now)).toBe("valid"));
  it("renova a menos de um minuto do fim", () => expect(sessionState(tokens(0.5), now)).toBe("renew"));
  it("renova um access token já expirado se o refresh ainda vale", () => expect(sessionState(tokens(-5), now)).toBe("renew"));
  it("acaba quando o refresh token expirou", () => expect(sessionState(tokens(-5, -1), now)).toBe("expired"));
});

describe("login", () => {
  it("valida antes de chamar a API", async () => {
    const auth = fakeAuth();
    const result = await makeLogin({ auth, session: memorySession() })("nao-e-email", "");
    expect(result.ok).toBe(false);
    expect(result.ok ? null : result.error.fieldErrors).toMatchObject({ email: expect.any(Array), password: expect.any(Array) });
    expect(auth.login).not.toHaveBeenCalled();
  });

  it("guarda a sessão e escolhe a única organização", async () => {
    const session = memorySession();
    const result = await makeLogin({ auth: fakeAuth(), session })(" ana@previta.ao ", "segredo");
    expect(result).toEqual(ok({ next: "home" }));
    expect(session.saved?.accessToken).toBe("at");
    expect(session.tenant).toBe("t1");
    expect(session.persistent).toBe(true);
  });

  it("sem \"Manter sessão iniciada\", guarda a sessão só até o browser fechar", async () => {
    const session = memorySession();
    await makeLogin({ auth: fakeAuth(), session })("ana@previta.ao", "segredo", false);
    expect(session.persistent).toBe(false);
  });

  it("pede a escolha quando há várias organizações", async () => {
    const session = memorySession();
    const auth = fakeAuth({ currentUser: vi.fn(async () => ok(user(["t1", "t2"]))) });
    const result = await makeLogin({ auth, session })("ana@previta.ao", "segredo");
    expect(result).toEqual(ok({ next: "choose-tenant" }));
    expect(session.tenant).toBeNull();
  });

  it("devolve o erro da API sem guardar nada", async () => {
    const session = memorySession();
    const error = appError("AUTH.INVALID_CREDENTIALS", "x", { status: 401 });
    const result = await makeLogin({ auth: fakeAuth({ login: vi.fn(async () => fail(error)) }), session })("ana@previta.ao", "errada");
    expect(result).toEqual(fail(error));
    expect(session.saved).toBeNull();
  });
});

describe("renovação da sessão", () => {
  it("não chama a API com o token ainda válido", async () => {
    const auth = fakeAuth();
    expect(await makeRenewSession({ auth })(tokens(5), now)).toEqual({ kind: "unchanged" });
    expect(auth.refresh).not.toHaveBeenCalled();
  });

  it("renova perto do fim", async () => {
    const outcome = await makeRenewSession({ auth: fakeAuth() })(tokens(0), now);
    expect(outcome.kind).toBe("renewed");
  });

  it("termina a sessão quando a API recusa o refresh token", async () => {
    const auth = fakeAuth({ refresh: vi.fn(async () => fail(appError("AUTH.INVALID_REFRESH_TOKEN", "x"))) });
    expect(await makeRenewSession({ auth })(tokens(0), now)).toEqual({ kind: "ended" });
  });

  it("mantém a sessão numa falha de rede", async () => {
    const auth = fakeAuth({ refresh: vi.fn(async () => fail(appError("CLIENT.NETWORK", "x"))) });
    expect(await makeRenewSession({ auth })(tokens(0), now)).toEqual({ kind: "unchanged" });
  });
});

describe("logout e organização", () => {
  it("apaga a sessão local mesmo que a API falhe", async () => {
    const session = memorySession(tokens(5));
    const auth = fakeAuth({ logout: vi.fn(async () => fail(appError("CLIENT.NETWORK", "x"))) });
    await makeLogout({ auth, session })();
    expect(session.saved).toBeNull();
  });

  it("recusa uma organização a que o utilizador não pertence", async () => {
    const session = memorySession(tokens(5));
    const result = await makeSelectTenant({ auth: fakeAuth(), session })("outra");
    expect(result.ok ? null : result.error.code).toBe("TENANT.NOT_MEMBER");
    expect(session.tenant).toBeNull();
  });
});

describe("validateNewMember", () => {
  it("exige um papel e password com 12 caracteres", () => {
    const errors = validateNewMember({ email: "a@b.ao", displayName: "Ana", initialPassword: "curta", roles: [], companyScope: [] });
    expect(Object.keys(errors ?? {})).toEqual(["initialPassword", "roles"]);
  });
});

describe("papel e empresas do membro (ADR-022)", () => {
  it.each([
    [["TENANT_ADMIN", "OCCUPATIONAL_TECHNICIAN"], [], "roles"],
    [["PLATFORM_SUPER_ADMIN"], [], "roles"],
    [["TENANT_ADMIN"], ["c1"], "companyScope"],
    [["COMPANY_ADMIN"], [], "companyScope"],
  ])("recusa %j com empresas %j", (roles, companyScope, field) => {
    expect(validateMemberAccess({ roles, companyScope })).toHaveProperty(field);
  });

  it.each([
    [["TENANT_ADMIN"], []],
    [["COMPANY_ADMIN"], ["c1"]],
    [["OCCUPATIONAL_TECHNICIAN"], []],
    [["OCCUPATIONAL_TECHNICIAN"], ["c1", "c2"]],
  ])("aceita %j com empresas %j", (roles, companyScope) => {
    expect(validateMemberAccess({ roles, companyScope })).toBeNull();
  });
});

describe("registo público", () => {
  const input = {
    organizationName: "  Clínica Luanda ",
    displayName: " Ana Silva ",
    email: " ana@clinica.ao ",
    password: "Password-forte-1",
    confirmation: "Password-forte-1",
  };

  it("valida antes de chamar a API", async () => {
    const auth = fakeAuth();
    const result = await makeRegister({ auth, session: memorySession() })({ ...input, organizationName: "", confirmation: "outra" });

    expect(result.ok ? null : Object.keys(result.error.fieldErrors ?? {})).toEqual(["organizationName", "confirmation"]);
    expect(auth.register).not.toHaveBeenCalled();
  });

  it("envia os dados limpos sem a confirmação, guarda a sessão e entra na nova organização", async () => {
    const auth = fakeAuth();
    const session = memorySession();

    const result = await makeRegister({ auth, session })(input);

    expect(result.ok).toBe(true);
    expect(auth.register).toHaveBeenCalledWith({
      organizationName: "Clínica Luanda",
      displayName: "Ana Silva",
      email: "ana@clinica.ao",
      password: "Password-forte-1",
    });
    expect(session.saved).not.toBeNull();
    expect(session.persistent).toBe(true);
    expect(session.tenant).toBe("t1");
  });

  it("devolve o email repetido da API sem guardar sessão", async () => {
    const auth = fakeAuth({ register: vi.fn(async () => fail(appError("IDENTITY.USER.EMAIL_TAKEN", "x", { status: 409 }))) });
    const session = memorySession();

    const result = await makeRegister({ auth, session })(input);

    expect(result.ok ? null : result.error.code).toBe("IDENTITY.USER.EMAIL_TAKEN");
    expect(session.saved).toBeNull();
  });
});

describe("mudar palavra-passe", () => {
  it("valida antes de chamar a API e não envia a confirmação", async () => {
    const auth = fakeAuth();
    const change = makeChangePassword({ auth });

    const mismatch = await change({ currentPassword: "Actual-123456", newPassword: "Nova-Password-1", confirmation: "outra" });
    const same = await change({ currentPassword: "Actual-123456", newPassword: "Actual-123456", confirmation: "Actual-123456" });
    const valid = await change({ currentPassword: "Actual-123456", newPassword: "Nova-Password-1", confirmation: "Nova-Password-1" });

    expect(mismatch.ok ? null : mismatch.error.fieldErrors).toHaveProperty("confirmation");
    expect(same.ok ? null : same.error.fieldErrors).toHaveProperty("newPassword");
    expect(valid.ok).toBe(true);
    expect(auth.changePassword).toHaveBeenCalledOnce();
    expect(auth.changePassword).toHaveBeenCalledWith("Actual-123456", "Nova-Password-1");
  });
});
