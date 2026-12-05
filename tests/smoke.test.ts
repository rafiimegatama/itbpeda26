import { describe, it, expect } from "vitest";
import { NAV_ITEMS, PROJECTS } from "@/lib/nav";

describe("scaffold smoke tests", () => {
  it("defines the four managed projects", () => {
    const codes = PROJECTS.map((p) => p.code);
    expect(codes).toEqual(["MDM", "NDL", "AIPL", "MM"]);
  });

  it("includes AI Product Line", () => {
    expect(PROJECTS.find((p) => p.code === "AIPL")?.name).toBe("AI Product Line");
  });

  it("has navigation items with unique routes", () => {
    const hrefs = NAV_ITEMS.map((n) => n.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toContain("/");
    expect(hrefs).toContain("/approvals");
  });
});
