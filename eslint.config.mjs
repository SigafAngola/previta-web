import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Fronteiras da arquitectura hexagonal (ver docs/arquitectura.md). Um import no sentido errado é erro de lint.
const restrict = (patterns) => ({ "no-restricted-imports": ["error", { patterns }] });

const coreForbidden = [
  { group: ["react", "react-dom", "react/*", "react-dom/*"], message: "O core não depende de React." },
  { group: ["next", "next/*"], message: "O core não depende de Next.js." },
  { group: ["@/adapters/*", "@/composition/*", "@/app/*", "@/ui/*"], message: "O core não conhece adaptadores, UI nem a composição." },
];

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "coverage/**"] },
  {
    files: ["src/core/**/*.ts"],
    rules: restrict(coreForbidden),
  },
  {
    files: ["src/adapters/**/*.ts"],
    rules: restrict([{ group: ["@/app/*", "@/ui/*", "@/composition/*"], message: "Os adaptadores só dependem do core." }]),
  },
  {
    files: ["src/ui/**/*.{ts,tsx}"],
    rules: restrict([
      { group: ["@/adapters/*", "@/composition/*", "@/app/*"], message: "A UI recebe dados e acções por props; não chama adaptadores." },
    ]),
  },
];

export default config;
