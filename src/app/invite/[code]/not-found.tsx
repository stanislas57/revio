import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function InvalidInvite() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold">Cette invitation n&apos;est pas valide</h1>
      <p className="text-muted-foreground">
        Le lien est incomplet ou mal copié. Demande à ton ami de te le renvoyer.
      </p>
      <Button asChild className="min-h-11">
        <Link href="/">Découvrir Revio</Link>
      </Button>
    </main>
  );
}
