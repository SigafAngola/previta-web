import type { Result } from "../shared/result";

export type LicenseStatus = "Pending" | "Approved" | "Rejected";
export type LicenseTarget = "Organization" | "Company";

export interface License {
  readonly id: string;
  readonly targetId: string;
  readonly target: LicenseTarget | string;
  readonly status: LicenseStatus | string;
  readonly proofName: string;
  readonly contentType: string;
  readonly proofLength: number;
  readonly submittedAt: Date;
  readonly validFrom: string | null;
  readonly validUntil: string | null;
  readonly reviewedBy: string | null;
  readonly reviewedAt: Date | null;
  readonly rejectionReason: string | null;
  readonly version: number;
}

export interface LicenseRepository {
  listOrganization(companyId?: string): Promise<Result<readonly License[]>>;
  submitOrganization(proof: File, companyId?: string): Promise<Result<License>>;
  getOrganization(licenseId: string, companyId?: string): Promise<Result<License>>;
  getProofOrganization(licenseId: string, companyId?: string): Promise<Result<LicenseProof>>;
  approveOrganization(licenseId: string, validFrom: string, validUntil: string, companyId?: string, expectedVersion?: number): Promise<Result<License>>;
  rejectOrganization(licenseId: string, reason: string, companyId?: string, expectedVersion?: number): Promise<Result<License>>;
  listCompany(companyId: string): Promise<Result<readonly License[]>>;
  submitCompany(companyId: string, proof: File): Promise<Result<License>>;
  getCompany(companyId: string, licenseId: string): Promise<Result<License>>;
  getProofCompany(companyId: string, licenseId: string): Promise<Result<LicenseProof>>;
  approveCompany(companyId: string, licenseId: string, validFrom: string, validUntil: string, expectedVersion?: number): Promise<Result<License>>;
  rejectCompany(companyId: string, licenseId: string, reason: string, expectedVersion?: number): Promise<Result<License>>;
}

export interface LicenseProof {
  readonly bytes: Uint8Array;
  readonly contentType: string;
  readonly fileName: string;
}

export const LicenseStatusLabels: Readonly<Record<LicenseStatus, string>> = {
  Pending: "Pendente",
  Approved: "Aprovada",
  Rejected: "Rejeitada",
};

export function makeListOrganizationLicenses(deps: { licenses: LicenseRepository }) {
  return (companyId?: string) => deps.licenses.listOrganization(companyId);
}
export function makeSubmitOrganizationLicense(deps: { licenses: LicenseRepository }) {
  return (proof: File, companyId?: string) => deps.licenses.submitOrganization(proof, companyId);
}
export function makeGetOrganizationLicense(deps: { licenses: LicenseRepository }) {
  return (licenseId: string, companyId?: string) => deps.licenses.getOrganization(licenseId, companyId);
}
export function makeApproveOrganizationLicense(deps: { licenses: LicenseRepository }) {
  return (licenseId: string, validFrom: string, validUntil: string, companyId?: string, expectedVersion?: number) =>
    deps.licenses.approveOrganization(licenseId, validFrom, validUntil, companyId, expectedVersion);
}
export function makeRejectOrganizationLicense(deps: { licenses: LicenseRepository }) {
  return (licenseId: string, reason: string, companyId?: string, expectedVersion?: number) =>
    deps.licenses.rejectOrganization(licenseId, reason, companyId, expectedVersion);
}
export function makeListCompanyLicenses(deps: { licenses: LicenseRepository }) {
  return (companyId: string) => deps.licenses.listCompany(companyId);
}
