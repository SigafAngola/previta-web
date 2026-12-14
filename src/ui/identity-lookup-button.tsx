"use client";

import { useState, useTransition } from "react";
import type { AngolaIdentityLookupResult, AngolaIdentityRecord } from "@/core/identity/angola-identity";

export function IdentityLookupButton({
  identifier,
  label,
  action,
  onFound,
}: {
  readonly identifier: string;
  readonly label: string;
  readonly action: (identifier: string) => Promise<AngolaIdentityLookupResult>;
  readonly onFound: (data: AngolaIdentityRecord) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  const lookup = () => {
    if (!identifier.trim() || pending) return;
    setMessage("");
    startTransition(async () => {
      const result = await action(identifier);
      if (result.ok) {
        onFound(result.data);
        setMessage("Dados encontrados. Reveja os campos preenchidos.");
      } else {
        setMessage(result.message);
      }
    });
  };

  return (
    <div className="identity-lookup">
      <button type="button" className="button" onClick={lookup} disabled={!identifier.trim() || pending}>
        {pending ? "A consultar…" : label}
      </button>
      <p className="identity-lookup-disclosure">Identificador da SIGAF</p>
      {message && <p className="identity-lookup-message" role="status">{message}</p>}
    </div>
  );
}
