import { describe, expect, it } from "vitest";
import { cleanTicker } from "../lib/sec/client";

describe("cleanTicker", () => {
  it("normalises case, whitespace and class-share dots", () => {
    expect(cleanTicker(" aapl ")).toBe("AAPL");
    expect(cleanTicker("brk.b")).toBe("BRK-B");
  });
  it("rejects junk", () => {
    expect(cleanTicker("")).toBeNull();
    expect(cleanTicker("../etc")).toBeNull();
    expect(cleanTicker("A".repeat(11))).toBeNull();
  });
});
