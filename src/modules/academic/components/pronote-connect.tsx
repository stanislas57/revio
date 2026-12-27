"use client";

import { useId, useState, useTransition } from "react";
import { Camera, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parsePronoteQr } from "../domain/pronote";
import { connectPronote } from "../server/pronote-actions";

/** Reads the QR code on a photo (or a screenshot) of the Pronote screen, in the browser: the picture is not sent. */
async function readQr(file: File): Promise<string | null> {
  const { default: jsQR } = await import("jsqr");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  for (const side of [1600, 1000, 2400]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) break;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const found = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    if (found?.data) {
      bitmap.close();
      return found.data;
    }
  }
  bitmap.close();
  return null;
}

const STEP = "grid size-8 shrink-0 place-items-center rounded-full font-heading text-sm font-black";

/** The three steps to link one's Pronote account (D-110): the QR code of Pronote, its 4-digit code, then « Connecter ». */
export function PronoteConnect() {
  const [qrText, setQrText] = useState<string | null>(null);
  const [server, setServer] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [reading, setReading] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileId = useId();
  const pinId = useId();

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    try {
      const text = await readQr(file);
      const qr = text ? parsePronoteQr(text) : null;
      if (!text) toast.error("Aucun QR code trouvé sur cette photo. Rapproche-toi de l'écran et recommence.");
      else if (!qr) toast.error("Ce QR code n'est pas un QR code de connexion Pronote.");
      else {
        setQrText(text);
        setServer(new URL(qr.url).hostname);
      }
    } catch {
      toast.error("Cette photo n'est pas lisible. Essaie une capture d'écran.");
    } finally {
      setReading(false);
    }
  };

  const connect = () =>
    startTransition(async () => {
      if (!qrText) return;
      const res = await connectPronote({ qrText, pin });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success(
        res.data.created > 0
          ? `Pronote est connecté : ${res.data.created} note${res.data.created > 1 ? "s" : ""} ajoutée${res.data.created > 1 ? "s" : ""}.`
          : "Pronote est connecté.",
      );
    });

  return (
    <section
      aria-labelledby="pronote-connect-title"
      className="space-y-5 [border-radius:36px_28px_40px_32px] bg-card p-5 ring-1 ring-revio-lilac-line sm:p-6 dark:ring-white/10"
    >
      <h2 id="pronote-connect-title" className="font-heading text-2xl font-black">
        Connecter Pronote
      </h2>
      <ol className="space-y-5">
        <li className="flex gap-3">
          <span aria-hidden className={`${STEP} bg-[#ede4ff] text-[#4a17a8]`}>
            1
          </span>
          <div className="space-y-1 text-sm">
            <p className="font-heading text-base font-bold">Dans Pronote, affiche le QR code</p>
            <p className="text-revio-text-readable">
              Sur un ordinateur, connecte-toi à Pronote et ouvre l&apos;icône QR code (connexion de
              l&apos;application mobile). Choisis un code à 4 chiffres : Pronote affiche alors un QR code,
              valable quelques minutes.
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <span aria-hidden className={`${STEP} bg-[#ffe3f2] text-[#9c0f62]`}>
            2
          </span>
          <div className="grow space-y-2 text-sm">
            <p className="font-heading text-base font-bold">Prends-le en photo</p>
            <label
              htmlFor={fileId}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#7b2ff7,#a322d0_55%,#c0157a)] px-5 font-heading font-bold text-white outline-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/40"
            >
              <Camera aria-hidden className="size-5" />
              {reading ? "Lecture…" : qrText ? "Reprendre la photo" : "Photographier le QR code"}
              <input
                id={fileId}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={reading || pending}
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </label>
            {server ? (
              <p
                role="status"
                className="flex items-center gap-1.5 font-semibold text-[#3f5a00] dark:text-revio-lime"
              >
                <Check aria-hidden className="size-4" /> QR code lu ({server})
              </p>
            ) : (
              <p className="text-revio-text-readable">
                Une capture d&apos;écran marche aussi. La photo est lue sur ton appareil, elle n&apos;est pas
                envoyée.
              </p>
            )}
          </div>
        </li>
        <li className="flex gap-3">
          <span aria-hidden className={`${STEP} bg-[#efffc4] text-[#3f5a00]`}>
            3
          </span>
          <div className="grow space-y-2 text-sm">
            <label htmlFor={pinId} className="block font-heading text-base font-bold">
              Le code à 4 chiffres choisi dans Pronote
            </label>
            <Input
              id={pinId}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{4}"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="h-12 max-w-40 text-center font-heading text-xl tracking-[0.4em]"
            />
          </div>
        </li>
      </ol>
      <Button
        type="button"
        className="min-h-12 w-full rounded-full bg-revio-lime font-heading text-base font-bold text-revio-midnight hover:bg-revio-lime/90"
        disabled={!qrText || pin.length !== 4 || pending}
        onClick={connect}
      >
        {pending ? "Connexion à Pronote…" : "Connecter Pronote"}
      </Button>
    </section>
  );
}
