import { describe, expect, it } from "vitest";
import { parseGameId } from "./parseGameId";

describe("parseGameId", () => {
  it("returns the number for a valid id", () => {
    expect(parseGameId("42")).toBe(42);
  });

  it("returns null for non-numeric text", () => {
    expect(parseGameId("abc")).toBeNull();
  });

  it("returns null when id is missing", () => {
    expect(parseGameId(undefined)).toBeNull();
  });

  it("returns null for a decimal", () => {
    expect(parseGameId("1.5")).toBeNull();
  });

  it("returns null for a negative number", () => {
    expect(parseGameId("-3")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(parseGameId("")).toBeNull();
  });
});
