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

describe("searchListings", async () => {
  const { searchListings } = await import("../lib/sec/client");
  // Order matters: SEC's file is roughly by market cap.
  const list = [
    { cik: 1, ticker: "AAPL", title: "Apple Inc." },
    { cik: 2, ticker: "MSFT", title: "MICROSOFT CORP" },
    { cik: 3, ticker: "BRK-B", title: "BERKSHIRE HATHAWAY INC" },
    { cik: 4, ticker: "APLE", title: "Apple Hospitality REIT, Inc." },
    { cik: 5, ticker: "AA", title: "Alcoa Corp" },
  ];
  const tickers = (q: string) => searchListings(list, q).map((c) => c.ticker);

  it("puts an exact ticker first, then ticker prefixes, then names", () => {
    expect(tickers("aa")).toEqual(["AA", "AAPL"]);
    expect(tickers("apple")).toEqual(["AAPL", "APLE"]);
  });
  it("matches every word of a company name, and class shares with a dot", () => {
    expect(tickers("hathaway berkshire")).toEqual(["BRK-B"]);
    expect(tickers("brk.b")).toEqual(["BRK-B"]);
  });
  it("returns nothing for blank input", () => {
    expect(tickers("  ")).toEqual([]);
  });
});
