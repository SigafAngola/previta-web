/** Confirmação de sucesso depois de um redireccionamento (?criada=1, ?alterada=1, ...): mostra a primeira que existir. */
export function Notice({ query, messages }: { readonly query: Readonly<Record<string, unknown>>; readonly messages: Readonly<Record<string, string>> }) {
  const key = Object.keys(messages).find((name) => query[name] !== undefined);
  if (!key) {
    return null;
  }
  return (
    <div className="alert alert-success" role="status">
      <p>{messages[key]}</p>
    </div>
  );
}
