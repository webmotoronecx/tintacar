import { NextRequest } from "next/server";
import { describe, expect, test } from "vitest";
import { proxy } from "@/proxy";

describe("proxy", () => {
  test("sends mixed-case URLs to the lowercase address with a 301, keeping the query", () => {
    const response = proxy(new NextRequest("https://tintacar.com.au/Car-Window-Tint/Ceramic-Window-Tint/?utm_source=Mail"));
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://tintacar.com.au/car-window-tint/ceramic-window-tint/?utm_source=Mail");
  });

  test("lets lowercase URLs through", () => {
    const response = proxy(new NextRequest("https://tintacar.com.au/car-window-tint/?s=Tint"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
