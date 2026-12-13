import "server-only";
import { cache } from "react";
import { ApiAuthGateway, ApiCompanyRepository, ApiMemberRepository, ApiTenantRepository } from "@/adapters/previta-api/repositories";
import { PrevitaHttpClient } from "@/adapters/previta-api/http-client";
import { CookieSessionStore } from "@/adapters/session/cookie-session-store";
import {
  makeAddMember,
  makeGetCurrentUser,
  makeListMembers,
  makeListSessions,
  makeLogin,
  makeLogout,
  makeRevokeSession,
  makeSelectTenant,
} from "@/core/identity/use-cases";
import { makeCreateCompany, makeGetCompany, makeListCompanies } from "@/core/organization/company";
import { makeAddTenantMember, makeCreateTenant, makeGetTenant } from "@/core/platform/tenant";
import { loadConfig } from "./config";

/**
 * Raiz de composição: o único sítio que liga as portas do core aos adaptadores.
 * As páginas e as Server Actions pedem casos de uso aqui; nunca instanciam adaptadores.
 * `cache` cria um contentor por pedido, para não partilhar estado entre utilizadores.
 */
export const container = cache(() => {
  const config = loadConfig();
  const session = new CookieSessionStore(config.secureCookies);
  const http = new PrevitaHttpClient({
    baseUrl: config.apiUrl,
    timeoutMs: config.apiTimeoutMs,
    credentials: {
      accessToken: async () => (await session.tokens())?.accessToken ?? null,
      tenantId: () => session.activeTenantId(),
    },
  });

  const auth = new ApiAuthGateway(http);
  const members = new ApiMemberRepository(http);
  const companies = new ApiCompanyRepository(http);
  const tenants = new ApiTenantRepository(http);

  return {
    session,
    login: makeLogin({ auth, session }),
    logout: makeLogout({ auth, session }),
    currentUser: cache(makeGetCurrentUser({ auth })),
    selectTenant: makeSelectTenant({ auth, session }),
    listSessions: makeListSessions({ auth }),
    revokeSession: makeRevokeSession({ auth }),
    listMembers: makeListMembers({ members }),
    addMember: makeAddMember({ members }),
    listCompanies: makeListCompanies({ companies }),
    getCompany: makeGetCompany({ companies }),
    createCompany: makeCreateCompany({ companies }),
    createTenant: makeCreateTenant({ tenants }),
    getTenant: makeGetTenant({ tenants }),
    addTenantMember: makeAddTenantMember({ tenants }),
  };
});
