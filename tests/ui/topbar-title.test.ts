import { describe, expect, it } from "vitest";
import { placeOf, type TopbarPlace } from "@/ui/topbar-title";

const places: TopbarPlace[] = [
  { href: "/", label: "Painel", section: null },
  { href: "/exames", label: "Exames", section: "Saúde ocupacional" },
  { href: "/exames/catalogo", label: "Catálogo clínico", section: "Saúde ocupacional" },
  { href: "/membros", label: "Membros", section: "Administração" },
];

describe("título do cabeçalho", () => {
  it("escolhe a página do menu mais específica", () => {
    expect(placeOf("/exames/catalogo", places)?.label).toBe("Catálogo clínico");
    expect(placeOf("/exames/0193/comprovativo", places)?.label).toBe("Exames");
    expect(placeOf("/membros/novo", places)?.section).toBe("Administração");
  });

  it("o Painel só no endereço inicial; fora do menu não há título", () => {
    expect(placeOf("/", places)?.label).toBe("Painel");
    expect(placeOf("/plataforma", places)).toBeUndefined();
  });
});
