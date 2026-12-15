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

describe("SEC requests", () => {
  it("fail as a config error, before any network call, when SEC_USER_AGENT is missing", async () => {
    const { lookupTicker } = await import("../lib/sec/client");
    const saved = process.env.SEC_USER_AGENT;
    delete process.env.SEC_USER_AGENT;
    await expect(lookupTicker("AAPL")).rejects.toMatchObject({ kind: "config", message: expect.stringMatching(/^SEC_USER_AGENT is not set/) });
    if (saved !== undefined) process.env.SEC_USER_AGENT = saved;
  });
});
