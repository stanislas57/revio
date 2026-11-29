import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { SheetOptions, SheetReview } from "@/modules/social/components/sheet-review";
import { sheetSummary } from "@/modules/social/domain/sheets";
import { userLabel } from "@/modules/social/domain/names";
import { getSheet } from "@/modules/social/server/sheets";

export const metadata: Metadata = { title: "Réviser la fiche" };

export default async function SheetPage({ params }: { params: Promise<{ id: string }> }) {
  const sheet = await getSheet((await params).id);
  if (!sheet) notFound();
  return (
    <>
      <Link
        href="/social/fiches"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Toutes les fiches
      </Link>
      <PageHeader
        title={sheet.title}
        description={`${sheet.isMine ? "Ta fiche" : `Fiche de ${userLabel(sheet.author)}`} · ${sheetSummary(sheet)}`}
      />
      <div className="mx-auto max-w-xl space-y-6">
        <SheetReview sheet={sheet} />
        <SheetOptions sheet={sheet} />
      </div>
    </>
  );
}
