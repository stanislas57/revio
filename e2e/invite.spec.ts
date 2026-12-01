import { expect, test, type Page } from "@playwright/test";
import { newAccount } from "./support/new-account";

// Connected scenario: `npm run test:e2e:connected`.
test.skip(!process.env.E2E_CONNECTED, "needs the local fake Supabase server");

/** Opens the invitation link as a visitor and waits until the invitation is remembered. */
async function openInvite(page: Page, code: string) {
  await page.goto(`/invite/${code}`);
  await expect
    .poll(async () => (await page.context().cookies()).some((c) => c.name === "revio-invite"))
    .toBe(true);
}

/** Some browsers (Chrome on macOS) have a system share sheet: remove it to get the window with the choices. */
async function withoutShareSheet(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  });
}

test.describe("invite a friend: one button, then the sharing choices (D-52)", () => {
  test("the page has one button only; the choices, the link and the QR code appear after the click", async ({
    page,
  }) => {
    await withoutShareSheet(page);
    const username = await newAccount(page, "inv");
    await page.goto("/social");

    // Nothing else on the page: no list of apps, no link, no QR code.
    const invite = page.getByRole("button", { name: "Inviter un ami" });
    await expect(invite).toBeVisible();
    await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copier le lien" })).toHaveCount(0);
    await expect(page.getByTestId("invite-url")).toHaveCount(0);
    await expect(page.getByRole("img", { name: "QR code de ton lien d'invitation" })).toHaveCount(0);

    // No share sheet in this browser: a short window lists the choices.
    await invite.click();
    const dialog = page.getByRole("dialog", { name: "Inviter un ami" });
    await expect(dialog.getByTestId("invite-url")).toHaveText(new RegExp(`/invite/${username}$`));
    await expect(dialog.getByRole("img", { name: "QR code de ton lien d'invitation" })).toBeVisible();

    // Public share links, no API key.
    const href = (name: string) => dialog.getByRole("link", { name }).getAttribute("href");
    expect(await href("WhatsApp")).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(await href("SMS")).toMatch(/^sms:\?&body=/);
    expect(await href("Snapchat")).toMatch(/^https:\/\/www\.snapchat\.com\/scan\?attachmentUrl=/);
    expect(decodeURIComponent((await href("Snapchat")) ?? "")).toContain(`/invite/${username}`);

    for (const name of ["WhatsApp", "SMS", "Snapchat"]) {
      const box = await dialog.getByRole("link", { name }).boundingBox();
      expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
    }
    for (const name of ["Instagram", "Messenger", "Copier le lien"]) {
      const box = await dialog.getByRole("button", { name }).boundingBox();
      expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
    }
    // The window closes with Escape and the choices go away with it.
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("« Copier le lien » copies the link; Instagram copies it with a note to paste it in a DM", async ({
    browser,
  }) => {
    const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    await withoutShareSheet(page);
    const username = await newAccount(page, "invcopy");
    await page.goto("/social");
    await page.getByRole("button", { name: "Inviter un ami" }).click();
    const dialog = page.getByRole("dialog", { name: "Inviter un ami" });
    // The live region exists before the click (otherwise screen readers may miss the announcement).
    await expect(dialog.getByRole("status").filter({ hasText: /^$/ })).toBeAttached();

    await dialog.getByRole("button", { name: "Copier le lien" }).click();
    await expect(dialog.getByRole("status").filter({ hasText: "Lien copié." })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      new RegExp(`^https?://[^/]+/invite/${username}$`),
    );

    await dialog.getByRole("button", { name: "Instagram" }).click();
    await expect(dialog.getByText("colle-le en message privé sur Instagram")).toBeVisible();
    await context.close();
  });

  test("when the browser refuses to copy, the message is shown to copy by hand", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
        configurable: true,
      });
    });
    await withoutShareSheet(page);
    const username = await newAccount(page, "invdeny");
    await page.goto("/social");
    await page.getByRole("button", { name: "Inviter un ami" }).click();
    const dialog = page.getByRole("dialog", { name: "Inviter un ami" });
    await dialog.getByRole("button", { name: "Copier le lien" }).click();
    await expect(dialog.getByRole("status").filter({ hasText: "Copie impossible" })).toBeVisible();
    await expect(dialog.getByLabel("Message d'invitation à copier")).toHaveValue(
      new RegExp(`/invite/${username}`),
    );
  });

  test("the share sheet is used when the browser has one: no window, no list of apps", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __shared?: unknown };
      Object.defineProperty(navigator, "share", {
        value: (data: unknown) => {
          w.__shared = data;
          return Promise.resolve();
        },
        configurable: true,
      });
    });
    const username = await newAccount(page, "invshare");
    await page.goto("/social");
    await page.getByRole("button", { name: "Inviter un ami" }).click();
    const shared = await page.evaluate(() => (window as unknown as { __shared?: { url: string } }).__shared);
    expect(shared?.url).toMatch(new RegExp(`/invite/${username}$`));
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Instagram" })).toHaveCount(0);
  });

  test("when the share sheet is cancelled nothing opens; when the system refuses it the choices appear", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      let calls = 0;
      Object.defineProperty(navigator, "share", {
        value: () => {
          calls += 1;
          return Promise.reject(
            calls === 1
              ? new DOMException("cancelled", "AbortError")
              : new DOMException("no", "NotAllowedError"),
          );
        },
        configurable: true,
      });
    });
    await newAccount(page, "invabort");
    await page.goto("/social");
    const invite = page.getByRole("button", { name: "Inviter un ami" });
    await invite.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await invite.click();
    await expect(page.getByRole("dialog", { name: "Inviter un ami" })).toBeVisible();
  });
});

test.describe("opening an invitation link", () => {
  test("a visitor signs up, then the friend request is sent by itself", async ({ browser }) => {
    const alice = await (await browser.newContext()).newPage();
    const aliceName = await newAccount(alice, "alice");

    const bob = await (await browser.newContext()).newPage();
    await openInvite(bob, aliceName);
    await expect(bob.getByRole("heading", { level: 1 })).toContainText("Un ami t'invite");
    await expect(bob.getByRole("link", { name: "Rejoindre Revio" })).toHaveAttribute(
      "href",
      "/connexion?mode=inscription",
    );
    const bobName = await newAccount(bob, "bob"); // sign-up, username, onboarding skipped
    await expect(bob.getByText("Demande d'ami envoyée")).toBeVisible();
    // Sent only once: the invitation is forgotten.
    expect((await bob.context().cookies()).some((c) => c.name === "revio-invite")).toBe(false);

    await alice.goto("/social");
    await expect(alice.getByText(bobName).first()).toBeVisible();
    await expect(alice.getByRole("button", { name: "Accepter" })).toBeVisible();
  });

  test("a signed-in user is sent to Social and the request goes out", async ({ browser }) => {
    const alice = await (await browser.newContext()).newPage();
    const aliceName = await newAccount(alice, "alice2");
    const carol = await (await browser.newContext()).newPage();
    const carolName = await newAccount(carol, "carol");

    await carol.goto(`/invite/${aliceName}`);
    await expect(carol).toHaveURL(/\/social/);
    await expect(carol.getByText("Demande d'ami envoyée")).toBeVisible();

    await alice.goto("/social");
    await expect(alice.getByText(carolName).first()).toBeVisible();
  });

  test("one's own link, a stranger's code and a malformed code are handled", async ({ page }) => {
    const me = await newAccount(page, "own");
    await page.goto(`/invite/${me}`);
    await expect(page).toHaveURL(/\/social/);
    await expect(page.getByText("C'est ton propre lien d'invitation.")).toBeVisible();

    await page.goto("/invite/zz_nobody_here_1");
    await expect(page).toHaveURL(/\/social/);
    await expect(page.getByText("Cette invitation n'est plus valable.")).toBeVisible();

    const bad = await page.goto("/invite/Not%20A%20Code");
    expect(bad?.status()).toBe(404);
  });
});
