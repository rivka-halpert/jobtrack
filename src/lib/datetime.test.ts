import { describe, expect, it } from "vitest";
import { localInputToIso, readTzOffset } from "./datetime";

describe("localInputToIso", () => {
  it("converts Israel winter time (UTC+2 → offset -120)", () => {
    expect(localInputToIso("2026-12-01T10:30", -120)).toBe("2026-12-01T08:30:00.000Z");
  });
  it("converts Israel summer time (UTC+3 → offset -180)", () => {
    expect(localInputToIso("2026-07-01T10:30", -180)).toBe("2026-07-01T07:30:00.000Z");
  });
  it("treats missing offset as UTC and keeps explicit zones", () => {
    expect(localInputToIso("2026-12-01T10:30", null)).toBe("2026-12-01T10:30:00.000Z");
    expect(localInputToIso("2026-12-01T10:30:00+02:00", 999)).toBe("2026-12-01T08:30:00.000Z");
  });
  it("rejects garbage", () => {
    expect(() => localInputToIso("not a date", 0)).toThrow();
  });
});

describe("readTzOffset", () => {
  it("accepts sane offsets only", () => {
    const fd = new FormData();
    fd.set("tz_offset", "-120");
    expect(readTzOffset(fd)).toBe(-120);
    fd.set("tz_offset", "99999");
    expect(readTzOffset(fd)).toBeNull();
  });
});
