import { expect, test } from "@playwright/test";

// Public "note à viser" calculator: reachable signed out, computes in the browser, sends nothing.
test.describe("public target grade calculator", () => {
  test("shows the example result, then updates it", async ({ page }) => {
    await page.goto("/calculateur/note-a-viser");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const status = page.getByRole("status");
    await expect(status).toContainText("Moyenne actuelle : 10");
    await expect(status).toContainText("15/20");

    await page.getByLabel("Moyenne visée (/20)").fill("10");
    await expect(status).toContainText("10/20 pour avoir 10");
  });

  test("adds and removes grades", async ({ page }) => {
    await page.goto("/calculateur/note-a-viser");
    await page.getByRole("button", { name: "Ajouter une note" }).click();
    await page.getByLabel("Note 3", { exact: true }).fill("20");
    // (8 + 22 + 20) / 4 = 12.5
    await expect(page.getByRole("status")).toContainText("12,5");
    await page.getByRole("button", { name: "Retirer la note 3" }).click();
    await expect(page.getByRole("status")).toContainText("Moyenne actuelle : 10");
  });

  test("makes no network request while calculating", async ({ page }) => {
    await page.goto("/calculateur/note-a-viser");
    await page.waitForLoadState("networkidle");
    const requests: string[] = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.getByLabel("Note 1", { exact: true }).fill("14");
    await expect(page.getByRole("status")).toContainText("Moyenne actuelle : 12");
    expect(requests).toEqual([]);
  });

  test("is listed in the sitemap and not blocked by robots.txt", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/calculateur/note-a-viser");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /accueil");
    expect(robots).not.toContain("Disallow: /calculateur");
  });

  test("does not scroll horizontally", async ({ page }) => {
    await page.goto("/calculateur/note-a-viser");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});
