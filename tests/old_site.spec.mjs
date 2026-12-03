// The old developer site kiranyelisetti.github.io (repo Desktop/kiranyelisetti-site) stays up because Bangle Bazaar's
// iPhone listing links to its privacy page and AdMob may still read its app-ads.txt. On 3 Dec 2026 Ravi asked for his
// name off it, and the Dawnray copy of the privacy policy turned out to be an older, less accurate text than the
// github.io copy. These checks keep his name off and keep both copies saying the same thing. Live sites only.
import { test, expect } from "@playwright/test";

const live = (process.env.BASE_URL || "").startsWith("https://");
test.skip(!live, "live site only: BASE_URL=https://dawnraystudios.com");

const OLD = "https://kiranyelisetti.github.io";
const PERSONAL = /yelisetti|ravi\s*kiran|ravikiranyelisetti18|raviyelisetti99|kiran yelisetti/i;

async function policyText(request, url) {
  const html = await (await request.get(url)).text();
  const main = html.replace(/<(style|script|header|footer|nav)[\s\S]*?<\/\1>/gi, "");
  return [...main.matchAll(/<p(?![^>]*class="date")[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim())
    .map((p) => p.replace(/ The same policy is published at .*$/i, ""))
    .filter(Boolean);
}

test("the old developer site shows no personal name or email", async ({ request }) => {
  for (const path of ["/", "/bangle-bazaar/privacy.html"]) {
    const r = await request.get(`${OLD}${path}`);
    expect(r.status(), path).toBe(200);
    const visible = (await r.text()).replace(/https?:\/\/kiranyelisetti\.github\.io[^"' ]*/gi, "");
    expect(visible, path).not.toMatch(PERSONAL);
    expect(visible, path).toContain("Dawnray Studios");
  }
});

test("the old developer site still serves app-ads.txt", async ({ request }) => {
  const r = await request.get(`${OLD}/app-ads.txt`);
  expect(r.status()).toBe(200);
  expect(await r.text()).toMatch(/^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0/m);
});

test("both Bangle Bazaar privacy policies say the same thing", async ({ request }) => {
  const dawnray = await policyText(request, "https://dawnraystudios.com/bangle-bazaar/privacy.html");
  const old = await policyText(request, `${OLD}/bangle-bazaar/privacy.html`);
  expect(old).toEqual(dawnray);
  const all = dawnray.join(" ");
  expect(all).toContain("tracking permission");
  expect(all).toContain("not described as anonymous");
  expect(all).not.toMatch(/does not identify you personally|This information stays on your phone/);
});
