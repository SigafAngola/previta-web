// O que o administrador pode fazer perante cada erro, para dar assistência ao utilizador.
const hints: Readonly<Record<string, string>> = {
  "AUTH.INVALID_CREDENTIALS":
    "Login falhado. Confirme com a pessoa o email da conta. Se a nota indicar conta bloqueada, aguarde o desbloqueio automático; se for a palavra-passe, a pessoa pode pedir ajuda a um administrador.",
  "AUTH.FORBIDDEN": "O papel da pessoa não permite esta operação. Reveja o papel dela em Membros.",
  "IDENTITY.MEMBERSHIP.SCOPE_OUTSIDE_OWN": "Um administrador de empresa tentou dar acesso a empresas que não gere. Atribua-lhe as empresas certas ou faça a alteração como administrador.",
  "IDENTITY.MEMBERSHIP.MANAGER_SCOPE_REQUIRED": "Um administrador de empresa tem de ficar com pelo menos uma empresa.",
  "IDENTITY.MEMBERSHIP.SELF_CHANGE": "Ninguém altera o próprio acesso: a alteração tem de ser feita por outro administrador.",
  "ORG.COMPANY.WORKER_LIMIT_REACHED": "A empresa atingiu o limite de trabalhadores activos. Aumente o limite na página da empresa, ou desactive quem já saiu.",
  "ORG.COMPANY.WORKER_LIMIT_BELOW_ACTIVE": "O limite pedido é inferior aos trabalhadores activos. Desactive trabalhadores primeiro.",
  "ORG.COMPANY.INACTIVE": "A empresa está inactiva. Reactive-a antes de admitir trabalhadores.",
  "ORG.WORKER.DOCUMENT_NUMBER_TAKEN": "Já existe um trabalhador com este documento. Procure-o em Trabalhadores: pode estar inactivo noutra empresa.",
  "CONCURRENCY.VERSION_MISMATCH": "Duas pessoas alteraram o mesmo registo. Basta recarregar a página e repetir.",
  "TENANT.NOT_MEMBER": "A pessoa tentou usar uma organização a que já não pertence. Verifique o acesso dela em Membros.",
  "REQUEST.RATE_LIMITED": "Demasiadas tentativas seguidas. A pessoa deve aguardar um minuto.",
  "SERVER.UNEXPECTED": "Erro inesperado no servidor. Envie esta referência à equipa técnica do PreVita: o detalhe está nos registos do servidor.",
};

export function supportHint(code: string): string | undefined {
  return hints[code] ?? (code.startsWith("VALIDATION.") ? "Algum campo foi mal preenchido; a mensagem indica quais." : undefined);
}
