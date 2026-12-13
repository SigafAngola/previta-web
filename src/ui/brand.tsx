import Link from "next/link";

/** Marca do produto: PREVITA, um produto SIGAF. */
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="PREVITA, página inicial">
      <span className="brand-mark" aria-hidden="true">
        P
      </span>
      <span className="brand-name">
        PREVITA
        <span className="brand-owner">um produto SIGAF</span>
      </span>
    </Link>
  );
}
