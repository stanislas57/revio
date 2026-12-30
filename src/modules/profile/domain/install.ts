/** How Revio can be added to the home screen on this device (D-137). Pure: tested without a browser. */
export type InstallWay = "installed" | "prompt" | "ios-safari" | "ios-other" | "none";

export function installWay(input: {
  standalone: boolean;
  userAgent: string;
  hasPrompt: boolean;
}): InstallWay {
  if (input.standalone) return "installed";
  if (input.hasPrompt) return "prompt";
  const ua = input.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua));
  if (ios) {
    // Only Safari can add a web app to the home screen on older iOS; other browsers say « open in Safari ».
    return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-other" : "ios-safari";
  }
  return "none";
}
