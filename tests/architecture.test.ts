import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Mesmas fronteiras que o eslint.config.mjs, verificadas também nos testes (como os ArchitectureTests da API).
const root = join(__dirname, "..", "src");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

function imports(path: string): string[] {
  const source = readFileSync(path, "utf8");
  return [...source.matchAll(/^\s*import[^"']*["']([^"']+)["']/gm)].map((match) => match[1]);
}

function violations(layer: string, forbidden: RegExp): string[] {
  return files(join(root, layer)).flatMap((path) =>
    imports(path)
      .filter((specifier) => forbidden.test(specifier))
      .map((specifier) => `${relative(root, path)} importa ${specifier}`),
  );
}

describe("arquitectura hexagonal", () => {
  it("o core não depende de React, Next.js, adaptadores, UI nem composição", () => {
    expect(violations("core", /^(react|react-dom|next)(\/|$)|^@\/(adapters|ui|app|composition)\//)).toEqual([]);
  });

  it("os adaptadores só dependem do core", () => {
    expect(violations("adapters", /^@\/(ui|app|composition)\//)).toEqual([]);
  });

  it("a UI não chama adaptadores nem a composição", () => {
    expect(violations("ui", /^@\/(adapters|composition|app)\//)).toEqual([]);
  });

  it("o core não usa fetch nem variáveis de ambiente", () => {
    const offenders = files(join(root, "core")).filter((path) => /\bfetch\(|process\.env/.test(readFileSync(path, "utf8")));
    expect(offenders.map((path) => relative(root, path))).toEqual([]);
  });
});
