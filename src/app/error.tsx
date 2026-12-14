"use client";

import { unstable_isUnrecognizedActionError } from "next/navigation";

/**
 * Erro inesperado numa página. Em produção o Next.js não mostra detalhes; a referência permite encontrá-lo nos logs.
 * Caso especial: um separador aberto antes de uma nova versão envia um formulário que o servidor já não conhece
 * ("Failed to find Server Action"). Não é uma falha: basta recarregar para obter a versão actual.
 */
export default function ErrorPage({ error, reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }) {
  // Guardado num boolean: como type guard, estreitaria `error` para `never` no ramo seguinte.
  const staleVersion: boolean = unstable_isUnrecognizedActionError(error);
  if (staleVersion) {
    return (
      <main className="auth-layout">
        <div className="auth-card" role="alert">
          <h1>A aplicação foi actualizada</h1>
          <p className="muted">
            Esta página foi aberta antes da actualização e o pedido não foi enviado. Recarregue a página e repita a
            operação.
          </p>
          <button type="button" className="button button-primary" onClick={() => window.location.reload()}>
            Recarregar página
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-layout">
      <div className="auth-card" role="alert">
        <h1>Ocorreu um erro</h1>
        <p className="muted">Não foi possível mostrar esta página. Tente de novo; se continuar, contacte o suporte.</p>
        {error.digest && <p className="alert-trace">Referência: {error.digest}</p>}
        <button type="button" className="button button-primary" onClick={reset}>
          Tentar de novo
        </button>
      </div>
    </main>
  );
}
