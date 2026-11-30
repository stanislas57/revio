"use client";

import { useState, useSyncExternalStore } from "react";
import { Camera, Copy, MessageCircle, Send, Smartphone, UserPlus } from "lucide-react";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inviteMessage, inviteUrl, shareLink, type ShareTarget } from "../domain/invite";
import { QrCode } from "./qr-code";

const noopSubscribe = () => () => {};

type Status = { kind: "idle" } | { kind: "copied"; text: string } | { kind: "manual" };

const SHARE_TEXT = "Salut ! Je révise avec Revio, une appli de révision avec des amis. Rejoins-moi :";

/**
 * « Inviter un ami » (D-52): ONE button on the page. It opens the phone's share sheet when the browser has one
 * (`navigator.share`: Snapchat, Instagram, Messages… whatever is installed); otherwise, and only after the click, a short
 * window lists WhatsApp, SMS, Snapchat, Instagram, Messenger and « Copier le lien », with the QR code. No API key, no
 * paid service, no fake share: Instagram and Messenger have no web link, so they copy the link with a note to paste it.
 * The link only carries the username (public); whoever opens it signs up or signs in, then the request is sent.
 */
export function ShareInvite({ username }: { username: string }) {
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
  const canShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const url = origin ? inviteUrl(origin, username) : "";
  const message = inviteMessage(username, url || undefined);

  async function copy(note: string) {
    try {
      await navigator.clipboard.writeText(url);
      setStatus({ kind: "copied", text: note });
    } catch {
      setStatus({ kind: "manual" });
    }
  }

  async function invite() {
    setStatus({ kind: "idle" });
    if (!canShare) {
      setOpen(true);
      return;
    }
    try {
      await navigator.share({ title: "Revio", text: SHARE_TEXT, url });
    } catch (error) {
      // Cancelled by the person: nothing to do. Refused by the system: the window with the choices takes over.
      if (!(error instanceof DOMException && error.name === "AbortError")) setOpen(true);
    }
  }

  const link = (target: ShareTarget) => shareLink(target, url, SHARE_TEXT);
  const disabled = url === "";
  const linkClass = "w-full gap-2 " + (disabled ? "pointer-events-none opacity-50" : "");

  return (
    <div className="flex flex-col items-start gap-2">
      <ChunkyButton
        size="lg"
        className="min-h-14 gap-3 px-7"
        onClick={() => void invite()}
        disabled={disabled}
      >
        <UserPlus aria-hidden /> Inviter un ami
      </ChunkyButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl font-extrabold">Inviter un ami</DialogTitle>
            <DialogDescription>
              Envoie ton lien : quand ton ami crée son compte ou se connecte, la demande d&apos;ami part toute
              seule. Il ne contient que ton pseudo, <strong>{username}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-2">
            {url ? <QrCode value={url} className="size-40 rounded-2xl border bg-white p-1" /> : null}
            <p className="text-center text-sm font-semibold break-all" data-testid="invite-url">
              {url || "…"}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <ChunkyButton asChild size="lg" variant="outline" className={linkClass}>
              <a href={link("whatsapp")} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden /> WhatsApp
              </a>
            </ChunkyButton>
            <ChunkyButton asChild size="lg" variant="outline" className={linkClass}>
              <a href={link("sms")}>
                <Smartphone aria-hidden /> SMS
              </a>
            </ChunkyButton>
            <ChunkyButton asChild size="lg" variant="outline" className={linkClass}>
              <a href={link("snapchat")} target="_blank" rel="noopener noreferrer">
                <Camera aria-hidden /> Snapchat
              </a>
            </ChunkyButton>
            <ChunkyButton
              size="lg"
              variant="outline"
              disabled={disabled}
              onClick={() => void copy("Lien copié, colle-le en message privé sur Instagram.")}
            >
              <Send aria-hidden /> Instagram
            </ChunkyButton>
            <ChunkyButton
              size="lg"
              variant="outline"
              disabled={disabled}
              onClick={() => void copy("Lien copié, colle-le dans Messenger.")}
            >
              <MessageCircle aria-hidden /> Messenger
            </ChunkyButton>
            <ChunkyButton
              size="lg"
              variant="secondary"
              disabled={disabled}
              onClick={() => void copy("Lien copié.")}
            >
              <Copy aria-hidden /> Copier le lien
            </ChunkyButton>
          </div>
          {status.kind === "manual" && (
            <textarea
              readOnly
              rows={3}
              aria-label="Message d'invitation à copier"
              defaultValue={message}
              onFocus={(e) => e.currentTarget.select()}
              className="block w-full rounded-xl border-2 bg-background p-3 text-center text-sm"
            />
          )}
          <p role="status" aria-live="polite" className="min-h-5 text-center text-sm">
            {status.kind === "copied" && status.text}
            {status.kind === "manual" &&
              "Copie impossible ici : sélectionne le message ci-dessus et copie-le."}
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
