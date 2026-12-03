// Dawnray Studios site checks. Runs against the local server, or the live site with BASE_URL.
// Ravi's rules checked here: no phone number anywhere (the proprietor's mobile stays private), the business
// name and city on every page, no sideways scroll at any width, day and night mode, motion that never hides content.
import { test, expect } from "@playwright/test";

const PAGES = ["/", "/privacy.html", "/bangle-bazaar/privacy.html"];
const WIDTHS = [320, 360, 390, 480, 768, 1024, 1280, 1440, 1920];
const INDIAN_MOBILE = /(?:\+91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

for (const path of PAGES) {
  test(`${path}: business details, no phone, no console errors`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/fonts\.g/.test(m.text())) errors.push(m.text()); });
    const res = await page.goto(path);
    expect(res.status()).toBe(200);
    const text = await page.locator("body").innerText();
    expect(text).toContain("Dawnray Studios");
    expect(text).toContain("Kakinada");
    expect(text).toContain("dawnraystudios@gmail.com");
    expect(text, "no phone number").not.toMatch(INDIAN_MOBILE);
    expect(await page.content()).not.toMatch(/href="tel:/);
    expect(text, "no dashes in copy").not.toMatch(/[–—]/);
    expect(errors).toEqual([]);
  });

  for (const scheme of ["light", "dark"]) {
    test(`${path}: no sideways scroll, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(150);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
}

test("every section is readable with motion turned off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hidden = await page.$$eval(".reveal", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
  expect(hidden).toBe(0);
});

test("content shows without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bangle Bazaar" })).toBeVisible();
  const hidden = await page.$$eval(".reveal", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
  expect(hidden).toBe(0);
  // Cloudflare's Email Address Obfuscation once turned the address into "[email protected]" for anyone without
  // JavaScript (29 Nov 2026). The contact email must be plain text and a plain mailto link.
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.locator("body").innerText(), path).toContain("dawnraystudios@gmail.com");
    expect(await page.content(), path).not.toMatch(/cdn-cgi\/l\/email-protection|data-cfemail|email protected/);
  }
  await expect(page.locator('a[href="mailto:dawnraystudios@gmail.com"]').first()).toBeAttached();
  await ctx.close();
});

test("reveals come in on the way down and rewind on the way up", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#games .game").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/\bin\b/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(card).not.toHaveClass(/\bin\b/);
});

test("theme toggle switches to night and back, and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: /switch to night mode/i });
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  // the background fades over a third of a second
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(18, 14, 36)");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /switch to day mode/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("internal links and assets resolve", async ({ page, request }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const urls = await page.$$eval("a[href], img[src], link[rel=stylesheet][href], script[src]", (els) =>
      els.map((e) => e.href || e.src).filter((u) => u.startsWith(location.origin)));
    for (const u of new Set(urls)) {
      const r = await request.get(u.split("#")[0]);
      expect(r.status(), u).toBe(200);
    }
  }
});

test("app-ads.txt, robots and sitemap are served", async ({ request }) => {
  const ads = await request.get("/app-ads.txt");
  expect(ads.status()).toBe(200);
  expect(await ads.text()).toMatch(/^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0/m);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<urlset");
});

// 3 Dec 2026: this page had been copied from the 28 Sep policy, which called the analytics anonymous and said nothing
// about iPhone. The 29 Sep policy on the old developer site was the accurate one. Keep the accurate statements here.
test("the Bangle Bazaar privacy policy matches what the game does", async ({ page }) => {
  await page.goto("/bangle-bazaar/privacy.html");
  const text = await page.locator("main").innerText();
  for (const must of ["consent service", "tracking permission", "not described as anonymous", "gameplay analytics is off by default"]) {
    expect(text, must).toContain(must);
  }
  expect(text).not.toMatch(/does not identify you personally|This information stays on your phone/);
});

test("the Google Play link points at Bangle Bazaar", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Get it on Google Play" }))
    .toHaveAttribute("href", "https://play.google.com/store/apps/details?id=com.kiranyelisetti.banglebazaar");
});
