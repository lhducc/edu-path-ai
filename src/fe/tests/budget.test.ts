import { expect, test } from "vitest";
import { parseMicroUsd } from "../src/features/budget/budget";
test("billing input uses exact micro-dollar units", () => {
  expect(parseMicroUsd("0.000001")).toBe(1);
  expect(parseMicroUsd("2.50")).toBe(2500000);
  expect(parseMicroUsd("0")).toBe(0);
  for (const input of ["", "-1", "0.0000001", "1e3", "NaN", "1001"])
    expect(parseMicroUsd(input)).toBeNull();
});
