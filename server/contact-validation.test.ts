import { describe, expect, it } from "vitest";
import { buildContactNameSchema } from "@shared/contact";

describe("contact name validation", () => {
  const schema = buildContactNameSchema();

  it("accepts common contact names", () => {
    expect(schema.parse("Ana Maria")).toBe("Ana Maria");
    expect(schema.parse("Jose-Luis")).toBe("Jose-Luis");
    expect(schema.parse("María O'Connor")).toBe("María O'Connor");
  });

  it("rejects names with digits", () => {
    expect(() => schema.parse("Juan123")).toThrow("Introduce un nombre valido");
    expect(() => schema.parse("1234")).toThrow("Introduce un nombre valido");
  });
});
