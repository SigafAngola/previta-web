import { describe, expect, it, vi } from "vitest";
import {
  makeRegisterClinicalProfessional,
  makeUpdateProfessionalProfile,
  validateNewClinicalProfessional,
  type ClinicalStaffRepository,
  type NewClinicalProfessional,
} from "@/core/clinical/staff";
import { ok } from "@/core/shared/result";

const doctor: NewClinicalProfessional = {
  role: "OCCUPATIONAL_DOCTOR",
  displayName: " Dra. Maria ",
  email: " maria@clinica.ao ",
  initialPassword: "Senha-Segura-123",
  licenseNumber: " oma-2041 ",
  specialty: " Medicina do Trabalho ",
  phone: "+244 923 000 101",
};

function repository(): ClinicalStaffRepository {
  return {
    list: vi.fn(),
    get: vi.fn(),
    register: vi.fn(async () => ok({} as never)),
    updateProfile: vi.fn(async () => ok({} as never)),
  };
}

describe("corpo clínico", () => {
  it("regista com a cédula em maiúsculas e sem espaços", async () => {
    const staff = repository();
    const result = await makeRegisterClinicalProfessional({ staff })(doctor);

    expect(result.ok).toBe(true);
    expect(staff.register).toHaveBeenCalledWith(
      expect.objectContaining({ licenseNumber: "OMA-2041", email: "maria@clinica.ao", displayName: "Dra. Maria", specialty: "Medicina do Trabalho" }),
    );
  });

  it("recusa papel não clínico, cédula em falta e telefone inválido sem chamar a API", async () => {
    const errors = validateNewClinicalProfessional({ ...doctor, role: "HR_MANAGER", licenseNumber: " ", phone: "liga-me" });

    expect(Object.keys(errors ?? {}).sort()).toEqual(["licenseNumber", "phone", "role"]);

    const staff = repository();
    const result = await makeUpdateProfessionalProfile({ staff })("u1", { licenseNumber: "", specialty: "", phone: "" });
    expect(result.ok).toBe(false);
    expect(staff.updateProfile).not.toHaveBeenCalled();
  });
});
