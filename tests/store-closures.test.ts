import { describe, expect, it } from "vitest";
import { closureNotice } from "@/lib/store-closures";

const now = new Date("2026-12-18T01:00:00Z"); // Fri 18 Dec in Sydney
const xmas = { from: "2026-12-24", to: "2027-01-04", note: "Christmas break" };

describe("closureNotice", () => {
  it("announces a closure starting within two weeks, with its note", () => {
    expect(closureNotice([xmas], now)).toBe("Closed Thu 24 Dec – Mon 4 Jan (Christmas break)");
  });
  it("keeps showing it while the store is closed", () => {
    expect(closureNotice([xmas], new Date("2026-12-30T01:00:00Z"))).toBe("Closed Thu 24 Dec – Mon 4 Jan (Christmas break)");
  });
  it("says nothing once it's over, or when it's further than two weeks away", () => {
    expect(closureNotice([xmas], new Date("2027-01-06T01:00:00Z"))).toBeNull();
    expect(closureNotice([xmas], new Date("2026-11-20T01:00:00Z"))).toBeNull();
  });
  it("a single public holiday reads as one day, the earliest first", () => {
    expect(closureNotice([xmas, { from: "2026-12-21", to: "2026-12-21", note: "" }], now)).toBe("Closed Mon 21 Dec");
  });
});
