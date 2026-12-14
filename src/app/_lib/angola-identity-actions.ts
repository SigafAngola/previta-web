"use server";

import { lookupAngolaIdentity } from "@/adapters/identity/baikapay-identity";
import type { AngolaIdentityLookupResult } from "@/core/identity/angola-identity";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import type { Permission } from "@/core/security/access";
import { loadConfig } from "@/composition/config";
import { requireUser } from "./session";

async function lookup(identifier: string, permission: Permission): Promise<AngolaIdentityLookupResult> {
  const user = await requireUser();
  if (!can(user, permission)) {
    return { ok: false, message: "Não tem permissão para consultar dados de identificação." };
  }
  const result = await lookupAngolaIdentity(identifier, loadConfig().angolaIdentityApiUrl);
  return result.ok ? { ok: true, data: result.value } : { ok: false, message: result.error.message };
}

export async function lookupWorkerIdentityAction(identifier: string): Promise<AngolaIdentityLookupResult> {
  return lookup(identifier, Permissions.WorkersManage);
}

export async function lookupCompanyIdentityAction(identifier: string): Promise<AngolaIdentityLookupResult> {
  return lookup(identifier, Permissions.CompaniesManage);
}
