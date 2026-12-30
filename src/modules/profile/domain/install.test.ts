import { describe, expect, it } from "vitest";
import { installWay } from "./install";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

describe("installWay", () => {
  it("says nothing more once Revio is on the home screen", () => {
    expect(installWay({ standalone: true, userAgent: IPHONE_SAFARI, hasPrompt: false })).toBe("installed");
  });
  it("uses the browser's own button when it offers one", () => {
    expect(installWay({ standalone: false, userAgent: ANDROID, hasPrompt: true })).toBe("prompt");
  });
  it("explains the Share menu on iPhone Safari", () => {
    expect(installWay({ standalone: false, userAgent: IPHONE_SAFARI, hasPrompt: false })).toBe("ios-safari");
  });
  it("tells other iPhone browsers to open Safari", () => {
    expect(installWay({ standalone: false, userAgent: IPHONE_CHROME, hasPrompt: false })).toBe("ios-other");
  });
  it("offers nothing where it cannot be done", () => {
    expect(installWay({ standalone: false, userAgent: ANDROID, hasPrompt: false })).toBe("none");
  });
});
