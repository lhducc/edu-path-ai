import { expect, test } from "vitest";
import {
  loginName,
  studentCode,
} from "../src/features/school/setup/setupModel";

test("student identities use K1 and a stable three-digit sequence", () => {
  expect(studentCode("K1", 1)).toBe("K1001");
  expect(studentCode("K1", 68)).toBe("K1068");
  expect(studentCode("K12", 999)).toBe("K12999");
  expect(loginName("Nguyễn Minh Anh", studentCode("K1", 1))).toBe("anhnmk1001");
  expect(loginName("Đỗ Đức An", studentCode("K1", 2))).toBe("anddk1002");
  for (const invalid of [0, -1, 1000, 1.5])
    expect(() => studentCode("K1", invalid)).toThrow();
});
