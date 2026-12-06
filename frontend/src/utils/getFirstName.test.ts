import { describe, expect, it } from "vitest";
import { getFirstName } from "./getFirstName";

describe("getFirstName", () => {
  it("returns the first word of a full name", () => {
    expect(getFirstName("John Smith")).toBe("John");
  });

  it("ignores spaces around the name", () => {
    expect(getFirstName(" Jane Doe")).toBe("Jane");
  });

  it("returns an empty string for an empty name", () => {
    expect(getFirstName("")).toBe("");
  });

  it("returns a single-word name unchanged", () => {
    expect(getFirstName("Bob")).toBe("Bob");
  });
});
