import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { container } from "@/composition/container";
import { AptitudeLabels, ExamKindLabels, ExamStatusLabels, expiredReason, formatBytes } from "@/core/clinical/exam";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { DateTime, ErrorState, PageHeader } from "@/ui/listing";
import { checked, requireUser } from "../../../_lib/session";
import { Notice } from "@/ui/notice";
import {
  AddExamItemForm,
  CancelExamForm,
  CompleteExamForm,
  RecordExamResultForm,
  RemoveExamItemForm,
  ScheduleExamForm,
  UploadExamDocumentForm,
} from "@/ui/exam-actions";
import { MaxPageSize } from "@/core/shared/paging";
import { addExamItemAction, cancelExamAction, completeExamAction, recordExamResultAction, removeExamItemAction, scheduleExamAction, uploadExamDocumentAction } from "../actions";

export const metadata: Metadata = { title: "Exame" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ExamPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    redirect("/");
  }

  const result = checked(await container().getExam(id));
  if (!result.ok) {
    if (result.error.status === 404) notFound();
    return <ErrorState error={result.error} />;
  }

  const exam = result.value;
  // Fora da data o exame é histórico: inactivo, só de consulta (a API também recusa alterações).
  const archived = exam.expired;
  const open = !archived && (exam.status === "Requested" || exam.status === "Scheduled");
  // A API confirma a regra: concluído o exame, só o médico que o concluiu carrega ou substitui o comprovativo.
  const doctor = can(user, Permissions.ClinicalAptitudeIssue) && exam.status !== "Cancelled";
  const canUpload = !archived && doctor && (exam.status !== "Completed" || exam.examinedByName === user.displayName);
  const typesResult = open && can(user, Permissions.ClinicalExamsManage)
    ? checked(await container().listExamTypes({ page: 1, pageSize: MaxPageSize, status: "Active", sort: "name" }))
    : null;
  return (
    <>
      <PageHeader title={`Exame de ${exam.workerName}`} description={`${ExamKindLabels[exam.kind]} · ${exam.companyName}`} actions={<Link href={archived ? "/exames/historico" : "/exames"} className="button">Voltar</Link>} />
      {archived && (
        <p className="alert alert-info exam-expired-notice" role="status">
          <strong>Exame fora da data · inactivo.</strong>{" "}
          {exam.status === "Scheduled"
            ? "A data marcada passou sem o exame ser realizado."
            : `A aptidão terminou em ${exam.validUntil}.`}{" "}
          O exame passou ao histórico e fica intacto, só para consulta: já não pode ser realizado, remarcado nem cancelado.
          {can(user, Permissions.ClinicalExamsManage) && (
            <> Para {exam.status === "Scheduled" ? "repetir o exame" : "renovar a aptidão"}, <Link href={`/exames/novo?workerId=${encodeURIComponent(exam.workerId)}`}>solicite um novo exame</Link>.</>
          )}
        </p>
      )}
      <Notice query={query} messages={{ pedido: "Exame solicitado.", agendado: "Agendamento guardado.", item: "Exame complementar acrescentado.", itemRemovido: "Exame complementar removido.", resultado: "Resultado guardado.", concluido: "Ficha de aptidão emitida.", cancelado: "Exame cancelado.", comprovativo: "Comprovativo do exame guardado." }} />
      <section className="exam-detail-grid">
        <div className="card">
          <h2>Informação do exame</h2>
          <dl className="details">
            <dt>Estado</dt><dd>{ExamStatusLabels[exam.status]}{archived && <> · <span className="badge badge-neutral">Inactivo · {expiredReason(exam)?.toLowerCase()}</span></>}</dd>
            <dt>Agendamento</dt><dd>{exam.scheduledFor ? <DateTime value={exam.scheduledFor} /> : "—"}</dd>
            <dt>Solicitado por</dt><dd>{exam.requestedByName ?? "—"}</dd>
            <dt>Aptidão</dt><dd>{exam.aptitude ? AptitudeLabels[exam.aptitude] : "—"}</dd>
            {!exam.clinicalAccess && <><dt>Restrições</dt><dd>{exam.restrictions ?? "—"}</dd></>}
            <dt>Validade</dt><dd>{exam.validUntil ?? "—"}</dd>
            <dt>Examinado por</dt><dd>{exam.examinedByName ?? "—"}</dd>
          </dl>
        </div>
        {exam.clinicalAccess && (
          <div className="card">
            <h2>Dados clínicos</h2>
            <dl className="details">
              <dt>Notas</dt><dd>{exam.clinicalNotes ?? "—"}</dd>
              <dt>Restrições</dt><dd>{exam.restrictions ?? "—"}</dd>
              <dt>Recomendações</dt><dd>{exam.recommendations ?? "—"}</dd>
            </dl>
          </div>
        )}
      </section>
      {(exam.document || canUpload || exam.status === "Completed") && (
        <section className="card exam-document">
          <h2>Comprovativo do exame</h2>
          {exam.document ? (
            <div className="exam-document-file">
              <a className="button" href={`/exames/${encodeURIComponent(exam.id)}/comprovativo`} target="_blank" rel="noopener">
                Ver / descarregar
              </a>
              <div>
                <strong>{exam.document.fileName}</strong>
                <p className="muted">
                  {formatBytes(exam.document.sizeBytes)} · carregado por {exam.document.uploadedByName ?? "—"} em <DateTime value={exam.document.uploadedAt} />
                </p>
              </div>
            </div>
          ) : (
            <p className="muted">
              {archived
                ? "Este exame ficou sem comprovativo."
                : exam.status === "Completed"
                ? "Ainda sem comprovativo. O médico que concluiu o exame carrega a ficha assinada; depois o RH pode descarregá-la para a Inspecção Geral do Trabalho."
                : "O médico carrega aqui a ficha assinada ou o relatório do exame."}
            </p>
          )}
          {canUpload ? (
            <UploadExamDocumentForm action={uploadExamDocumentAction} exam={exam} />
          ) : (
            !archived && doctor && exam.status === "Completed" && <p className="muted">Só o médico que concluiu o exame ({exam.examinedByName ?? "—"}) pode carregar o comprovativo.</p>
          )}
        </section>
      )}
      <section className="panel" id="realizar">
        <h2 className="panel-title">Exames complementares</h2>
        {exam.items.length === 0 ? (
          <p className="muted">Nenhum exame complementar associado.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Exame</th><th>Resultado</th><th>Estado</th><th>Realizado em</th>{can(user, Permissions.ClinicalResultsWrite) && open && <th>Ações</th>}</tr></thead>
              <tbody>
                {exam.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{exam.clinicalAccess ? (item.result ?? "—") : "Acesso restrito"}</td>
                    <td>{item.outcome ?? "Por realizar"}</td>
                    <td>{item.performedAt ? <DateTime value={item.performedAt} /> : "—"}</td>
                    {can(user, Permissions.ClinicalResultsWrite) && open && (
                      <td>
                        {item.hasResult ? (
                          <span className="muted">Registado</span>
                        ) : (
                          <RecordExamResultForm action={recordExamResultAction} exam={exam} item={item} />
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open && can(user, Permissions.ClinicalExamsManage) && (
        <section className="exam-actions-grid">
          {can(user, Permissions.ClinicalExamsSchedule) ? (
            <div className="card" id="agendamento">
              <h2>Agendamento</h2>
              <ScheduleExamForm action={scheduleExamAction} exam={exam} />
            </div>
          ) : (
            <div className="card">
              <h2>Agendamento</h2>
              <p className="muted">{exam.scheduledFor ? "Marcado pela clínica. Para mudar a data, fale com a clínica." : "A aguardar marcação pela clínica."}</p>
            </div>
          )}
          {typesResult?.ok && (
            <div className="card">
              <h2>Exames complementares</h2>
              <AddExamItemForm action={addExamItemAction} exam={exam} examTypes={typesResult.value.items} />
              {exam.items.map((item) => (
                <div className="exam-remove-item" key={item.id}>
                  <span>{item.name}</span>
                  <RemoveExamItemForm action={removeExamItemAction} exam={exam} item={item} />
                </div>
              ))}
            </div>
          )}
          <div className="card">
            <h2>Cancelamento</h2>
            <CancelExamForm action={cancelExamAction} exam={exam} />
          </div>
        </section>
      )}

      {open && can(user, Permissions.ClinicalAptitudeIssue) && (
        <section className="card">
          <h2>Ficha de aptidão</h2>
          <CompleteExamForm action={completeExamAction} exam={exam} />
        </section>
      )}
    </>
  );
}
