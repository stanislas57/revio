import { expect, test } from "@playwright/test";

// Hover exists only with a pointer: the phone project has none.
test.skip(({ isMobile }) => isMobile, "no hover on a touch screen");

// Buttons (D-76): a filled one lifts a little with a glow under the pointer, every one sends a ripple when pressed,
// and nothing moves with reduced motion (the system preference or Revio's own setting).

test("a filled button lifts with a glow on hover and ripples when pressed", async ({ page }) => {
  await page.goto("/design-system");
  const button = page
    .locator("[data-slot=button][data-variant=default]", { hasText: "Commencer une session" })
    .first();
  expect((await button.evaluate((el) => getComputedStyle(el).boxShadow)) === "none").toBe(true);
  await button.hover();
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).translate)).toBe("0px -2px");
  expect(await button.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");

  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  expect(await button.evaluate((el) => getComputedStyle(el, "::after").opacity)).toBe("1");
  await page.mouse.up();
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el, "::after").opacity)).toBe("0");
});

test("with reduced motion, nothing lifts and there is no ripple", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/design-system");
  const button = page
    .locator("[data-slot=button][data-variant=default]", { hasText: "Commencer une session" })
    .first();
  await button.hover();
  expect(await button.evaluate((el) => getComputedStyle(el).translate)).toMatch(/^(none|0px)$/);
  expect(await button.evaluate((el) => getComputedStyle(el, "::after").display)).toBe("none");

  // Revio's own setting does the same, whatever the system says.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => document.documentElement.setAttribute("data-motion", "reduce"));
  await button.hover();
  expect(await button.evaluate((el) => getComputedStyle(el).translate)).toBe("none");
  expect(await button.evaluate((el) => getComputedStyle(el, "::after").display)).toBe("none");
});
