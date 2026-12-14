import { describe, expect, it } from "vitest";
import { admissionsTrend, axisScale, isAtLimit, occupancy, percentOf } from "@/core/statistics/overview";

describe("axisScale", () => {
  it("arredonda o máximo para 1, 2, 5 × 10ⁿ e marca a metade quando é inteira", () => {
    expect(axisScale([3, 7, 1])).toEqual({ max: 10, ticks: [0, 5, 10] });
    expect(axisScale([12])).toEqual({ max: 20, ticks: [0, 10, 20] });
    expect(axisScale([1])).toEqual({ max: 1, ticks: [0, 1] });
    expect(axisScale([430])).toEqual({ max: 500, ticks: [0, 250, 500] });
  });

  it("com tudo a zero, o eixo vai até 1", () => {
    expect(axisScale([0, 0])).toEqual({ max: 1, ticks: [0, 1] });
    expect(axisScale([])).toEqual({ max: 1, ticks: [0, 1] });
  });
});

describe("admissionsTrend", () => {
  it("compara o mês actual (último) com o anterior", () => {
    const months = [
      { month: "2026-10-01", count: 2 },
      { month: "2026-11-01", count: 5 },
      { month: "2026-12-01", count: 3 },
    ];
    expect(admissionsTrend(months)).toEqual({ current: 3, previous: 5, change: -2 });
    expect(admissionsTrend([])).toEqual({ current: 0, previous: 0, change: 0 });
  });
});

describe("ocupação", () => {
  const company = { id: "1", name: "Norte", activeWorkers: 2, maxWorkers: 4 as number | null };

  it("calcula a ocupação só com limite", () => {
    expect(occupancy(company)).toBe(0.5);
    expect(occupancy({ ...company, maxWorkers: null })).toBeNull();
    expect(occupancy({ ...company, maxWorkers: 0 })).toBe(1);
  });

  it("está no limite quando os activos chegam ao máximo", () => {
    expect(isAtLimit(company)).toBe(false);
    expect(isAtLimit({ ...company, activeWorkers: 4 })).toBe(true);
    expect(isAtLimit({ ...company, maxWorkers: null, activeWorkers: 99 })).toBe(false);
  });

  it("percentagem inteira, zero sem total", () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(5, 0)).toBe(0);
  });
});
