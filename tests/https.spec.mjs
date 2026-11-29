// Ravi saw Chrome's "Not secure" on dawnraystudios.com (29 Nov 2026). The site is served through Cloudflare with
// its free certificate, because GitHub's certificate never issued. These checks run only against the live site.
import { test, expect } from "@playwright/test";

const live = (process.env.BASE_URL || "").startsWith("https://");
test.skip(!live, "live site only: BASE_URL=https://dawnraystudios.com");

test("plain http goes straight to https", async ({ request }) => {
  for (const path of ["/", "/privacy.html", "/bangle-bazaar/privacy.html", "/app-ads.txt"]) {
    const r = await request.get(`http://dawnraystudios.com${path}`, { maxRedirects: 0 });
    expect(r.status(), path).toBe(301);
    expect(r.headers()["location"], path).toBe(`https://dawnraystudios.com${path}`);
  }
});

test("www goes to the bare address over https", async ({ request }) => {
  for (const origin of ["http://www.dawnraystudios.com", "https://www.dawnraystudios.com"]) {
    const r = await request.get(`${origin}/`, { maxRedirects: 0 });
    expect(r.status(), origin).toBe(301);
    expect(r.headers()["location"], origin).toMatch(/^https:\/\/(www\.)?dawnraystudios\.com\/$/);
  }
  const end = await request.get("http://www.dawnraystudios.com/");
  expect(end.url()).toBe("https://dawnraystudios.com/");
  expect(end.status()).toBe(200);
});

test("every page and everything it loads is https", async ({ page }) => {
  const insecure = [];
  page.on("request", (r) => { if (r.url().startsWith("http://")) insecure.push(r.url()); });
  for (const path of ["/", "/privacy.html", "/bangle-bazaar/privacy.html"]) {
    const res = await page.goto(path);
    expect(res.status(), path).toBe(200);
    expect(page.url(), path).toMatch(/^https:\/\//);
  }
  expect(insecure, "no plain http requests (mixed content)").toEqual([]);
});
