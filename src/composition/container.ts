import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { ApiPasswordResetGateway } from "@/adapters/previta-api/password-reset";
import { ApiPricingRepository, ApiTenantRepository } from "@/adapters/previta-api/platform";
import { makeRequestPasswordReset, makeResetPassword, makeVerifyPasswordResetCode } from "@/core/identity/password-reset";
import { makeListPrices, makeSetPrice } from "@/core/platform/pricing";
import { makeAddTenantMember, makeCreateTenant, makeGetTenant } from "@/core/platform/tenant";
import {
  ApiAuthGateway,
  ApiCompanyRepository,
  ApiErrorReportRepository,
  ApiMemberRepository,
  ApiOrganizationRepository,
  ApiWorkerRepository,
} from "@/adapters/previta-api/repositories";
import { PrevitaHttpClient } from "@/adapters/previta-api/http-client";
import { ApiStatisticsRepository } from "@/adapters/previta-api/statistics";
import { ApiReportRepository } from "@/adapters/previta-api/reports";
import { ApiSurveillanceRepository } from "@/adapters/previta-api/surveillance";
import { ApiClinicalStaffRepository } from "@/adapters/previta-api/clinical-staff";
import { makeGetClinicalProfessional, makeListClinicalStaff, makeRegisterClinicalProfessional, makeUpdateProfessionalProfile } from "@/core/clinical/staff";
import { makeListSurveillance } from "@/core/clinical/surveillance";
import { makeExportAptitudeMap, makeSendReport, makeExportExamsReport } from "@/core/reports/report";
import { ApiExamRepository, ApiExamTypeRepository } from "@/adapters/previta-api/clinical";
import { ApiLicenseRepository } from "@/adapters/previta-api/billing";
import { ApiTicketRepository } from "@/adapters/previta-api/support-tickets";
import {
  makeChangeTicketPriority,
  makeChangeTicketStatus,
  makeCountTickets,
  makeGetTicket,
  makeListTickets,
  makeOpenTicket,
  makeReplyToTicket,
} from "@/core/support/ticket";
import { CookieSessionStore } from "@/adapters/session/cookie-session-store";
import {
  makeAddMember,
  makeChangeMemberAccess,
  makeChangePassword,
  makeGetCurrentUser,
  makeGetMember,
  makeListMembers,
  makeListSessions,
  makeLogin,
  makeLogout,
  makeRegister,
  makeRevokeMember,
  makeRevokeSession,
  makeSelectTenant,
} from "@/core/identity/use-cases";
import {
  makeCreateCompany,
  makeGetCompany,
  makeGetCompanyLogo,
  makeGetCompanySubscription,
  makeListCompanies,
  makeRenameCompany,
  makeSetCompanyActive,
  makeSetWorkerLimit,
} from "@/core/organization/company";
import { makeGetOrganization, makeRenameOrganization } from "@/core/organization/organization";
import { makeCreateWorker, makeGetWorker, makeListWorkers, makeSetWorkerActive, makeUpdateWorker } from "@/core/organization/worker";
import { makeGetStatistics } from "@/core/statistics/overview";
import {
  makeApproveOrganizationLicense,
  makeGetOrganizationLicense,
  makeListCompanyLicenses,
  makeListOrganizationLicenses,
  makeRejectOrganizationLicense,
  makeSubmitOrganizationLicense,
} from "@/core/billing/license";
import {
  makeAddExamItem,
  makeCancelExam,
  makeCompleteExam,
  makeGetExam,
  makeGetExamDocument,
  makeListExams,
  makeRecordExamResult,
  makeRemoveExamItem,
  makeRequestExam,
  makeScheduleExam,
  makeUploadExamDocument,
} from "@/core/clinical/exam";
import {
  makeCreateExamType,
  makeListExamTypes,
  makeLoadDefaultExamTypes,
  makeSetExamTypeActive,
  makeUpdateExamType,
} from "@/core/clinical/exam-type";
import { makeFindErrorReport, makeListErrorReports } from "@/core/support/error-report";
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
    userAgent: async () => (await headers()).get("user-agent"),
  });

  const auth = new ApiAuthGateway(http);
  const members = new ApiMemberRepository(http);
  const companies = new ApiCompanyRepository(http);
  const organization = new ApiOrganizationRepository(http);
  const workers = new ApiWorkerRepository(http);
  const reports = new ApiErrorReportRepository(http);
  const statistics = new ApiStatisticsRepository(http);
  const clinicalReports = new ApiReportRepository(http);
  const surveillance = new ApiSurveillanceRepository(http);
  const staff = new ApiClinicalStaffRepository(http);
  const examTypes = new ApiExamTypeRepository(http);
  const exams = new ApiExamRepository(http);
  const licenses = new ApiLicenseRepository(http);
  const tenants = new ApiTenantRepository(http);
  const pricing = new ApiPricingRepository(http);
  const passwordReset = new ApiPasswordResetGateway(http);
  const tickets = new ApiTicketRepository(http);

  return {
    session,
    login: makeLogin({ auth, session }),
    register: makeRegister({ auth, session }),
    logout: makeLogout({ auth, session }),
    currentUser: cache(makeGetCurrentUser({ auth })),
    selectTenant: makeSelectTenant({ auth, session }),
    listSessions: makeListSessions({ auth }),
    revokeSession: makeRevokeSession({ auth }),
    changePassword: makeChangePassword({ auth }),
    listMembers: makeListMembers({ members }),
    getMember: makeGetMember({ members }),
    addMember: makeAddMember({ members }),
    changeMemberAccess: makeChangeMemberAccess({ members }),
    revokeMember: makeRevokeMember({ members }),
    listCompanies: makeListCompanies({ companies }),
    getCompany: makeGetCompany({ companies }),
    getCompanyLogo: makeGetCompanyLogo({ companies }),
    getCompanySubscription: makeGetCompanySubscription({ companies }),
    createCompany: makeCreateCompany({ companies }),
    renameCompany: makeRenameCompany({ companies }),
    setCompanyActive: makeSetCompanyActive({ companies }),
    setWorkerLimit: makeSetWorkerLimit({ companies }),
    getOrganization: makeGetOrganization({ organization }),
    renameOrganization: makeRenameOrganization({ organization }),
    listWorkers: makeListWorkers({ workers }),
    getWorker: makeGetWorker({ workers }),
    createWorker: makeCreateWorker({ workers }),
    updateWorker: makeUpdateWorker({ workers }),
    setWorkerActive: makeSetWorkerActive({ workers }),
    listErrorReports: makeListErrorReports({ reports }),
    findErrorReport: makeFindErrorReport({ reports }),
    getStatistics: makeGetStatistics({ statistics }),
    exportExamsReport: makeExportExamsReport({ reports: clinicalReports }),
    exportAptitudeMap: makeExportAptitudeMap({ reports: clinicalReports }),
    sendReport: makeSendReport({ reports: clinicalReports }),
    listSurveillance: makeListSurveillance({ surveillance }),
    listClinicalStaff: makeListClinicalStaff({ staff }),
    getClinicalProfessional: makeGetClinicalProfessional({ staff }),
    registerClinicalProfessional: makeRegisterClinicalProfessional({ staff }),
    updateProfessionalProfile: makeUpdateProfessionalProfile({ staff }),
    listExamTypes: makeListExamTypes({ examTypes }),
    createExamType: makeCreateExamType({ examTypes }),
    updateExamType: makeUpdateExamType({ examTypes }),
    setExamTypeActive: makeSetExamTypeActive({ examTypes }),
    loadDefaultExamTypes: makeLoadDefaultExamTypes({ examTypes }),
    listExams: makeListExams({ exams }),
    getExam: makeGetExam({ exams }),
    requestExam: makeRequestExam({ exams }),
    scheduleExam: makeScheduleExam({ exams }),
    addExamItem: makeAddExamItem({ exams }),
    removeExamItem: makeRemoveExamItem({ exams }),
    recordExamResult: makeRecordExamResult({ exams, now: () => new Date() }),
    completeExam: makeCompleteExam({ exams, now: () => new Date() }),
    cancelExam: makeCancelExam({ exams }),
    uploadExamDocument: makeUploadExamDocument({ exams }),
    getExamDocument: makeGetExamDocument({ exams }),
    listOrganizationLicenses: makeListOrganizationLicenses({ licenses }),
    submitOrganizationLicense: makeSubmitOrganizationLicense({ licenses }),
    getOrganizationLicense: makeGetOrganizationLicense({ licenses }),
    approveOrganizationLicense: makeApproveOrganizationLicense({ licenses }),
    rejectOrganizationLicense: makeRejectOrganizationLicense({ licenses }),
    listCompanyLicenses: makeListCompanyLicenses({ licenses }),
    getLicenseProofOrganization: (licenseId: string, companyId?: string) => licenses.getProofOrganization(licenseId, companyId),
    getLicenseProofCompany: (companyId: string, licenseId: string) => licenses.getProofCompany(companyId, licenseId),
    submitCompanyLicense: (companyId: string, proof: File) => licenses.submitCompany(companyId, proof),
    approveCompanyLicense: (companyId: string, licenseId: string, validFrom: string, validUntil: string, expectedVersion?: number) =>
      licenses.approveCompany(companyId, licenseId, validFrom, validUntil, expectedVersion),
    rejectCompanyLicense: (companyId: string, licenseId: string, reason: string, expectedVersion?: number) =>
      licenses.rejectCompany(companyId, licenseId, reason, expectedVersion),
    // Pedidos de suporte (tickets): qualquer membro abre; agentes do tenant e da plataforma respondem.
    listTickets: makeListTickets({ tickets }),
    countTickets: makeCountTickets({ tickets }),
    getTicket: makeGetTicket({ tickets }),
    openTicket: makeOpenTicket({ tickets }),
    replyToTicket: makeReplyToTicket({ tickets }),
    changeTicketStatus: makeChangeTicketStatus({ tickets }),
    changeTicketPriority: makeChangeTicketPriority({ tickets }),
    // Recuperação de palavra-passe (anónima).
    requestPasswordReset: makeRequestPasswordReset({ reset: passwordReset }),
    verifyPasswordResetCode: makeVerifyPasswordResetCode({ reset: passwordReset }),
    resetPassword: makeResetPassword({ reset: passwordReset }),
    // Equipa PREVITA (papéis de plataforma).
    createTenant: makeCreateTenant({ tenants }),
    getTenant: makeGetTenant({ tenants }),
    addTenantMember: makeAddTenantMember({ tenants }),
    listPrices: makeListPrices({ pricing }),
    setPrice: makeSetPrice({ pricing }),
  };
});
