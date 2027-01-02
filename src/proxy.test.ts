import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth/jwt", () => ({ getToken: vi.fn() }));

import { getToken } from "next-auth/jwt";
import { config, proxy } from "./proxy";

const open = (path: string) =>
  proxy(new NextRequest(`https://example.com${path}`));
const matches = (path: string) =>
  new RegExp(`^${config.matcher[0]}$`).test(path);

beforeEach(() => vi.mocked(getToken).mockResolvedValue(null));

describe("proxy, signed out", () => {
  it("shows the landing pages", async () => {
    expect((await open("/zh-TW")).headers.get("location")).toBeNull();
  });

  it("asks for a sign-in everywhere else", async () => {
    for (const path of ["/classes", "/zh-TW/classes", "/zh-TWx", "/en"]) {
      const location = (await open(path)).headers.get("location");
      expect(location, path).toContain("/api/auth/signin");
    }
    expect((await open("/api/classes")).status).toBe(401);
  });

  it("leaves only the files for search engines out", () => {
    expect(matches("/robots.txt")).toBe(false);
    expect(matches("/sitemap.xml")).toBe(false);
    for (const path of ["/classes", "/api/classes", "/robots.txt/classes"]) {
      expect(matches(path), path).toBe(true);
    }
  });
});
