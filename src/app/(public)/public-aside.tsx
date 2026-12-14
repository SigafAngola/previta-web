import Image from "next/image";
import { CheckIcon } from "@/ui/icons";
import consulta from "./login/consulta.jpg";

const highlights = [
  "Exames e aptidões com periodicidade controlada",
  "Fichas clínicas com acesso por perfil (Lei 22/11)",
  "Conformidade com a Lei 12/23 e o DP 179/24",
];

/** Painel com fotografia e destaques do produto, à esquerda do login e do registo. */
export function PublicAside({ year }: { readonly year: number }) {
  return (
    <section className="login-aside" aria-label="Sobre o PreVita">
      <Image
        src={consulta}
        alt="Médica a auscultar uma paciente numa consulta de medicina do trabalho"
        className="login-aside-photo"
        fill
        priority
        placeholder="blur"
        sizes="(max-width: 900px) 1px, 42vw"
      />

      <div className="login-aside-body">
        <p className="login-aside-title">Gestão de saúde ocupacional</p>
        <p className="login-aside-text">
          Exames, aptidões, consultas e conformidade legal dos colaboradores da sua organização, num só sítio.
        </p>
        <ul className="login-highlights">
          {highlights.map((item) => (
            <li key={item}>
              <CheckIcon />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <p className="login-aside-footer">© {year} PreVita · Um produto SIGAF</p>
    </section>
  );
}
