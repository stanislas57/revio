import Link from "next/link";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import type { Priority, PriorityLevel } from "../domain/tonight";
import { RefreshOnReturn } from "./refresh-on-return";

const LEVEL: Record<PriorityLevel, { label: string; chip: string; bar: string }> = {
  urgent: { label: "🔥 urgent", chip: "bg-[#ffe1e1] text-[#9b1c1c]", bar: "bg-[#ef4444]" },
  soon: { label: "bientôt", chip: "bg-[#fff1c7] text-[#7a4a00]", bar: "bg-[#f59e0b]" },
  ok: { label: "✓ ok", chip: "bg-[#dcfce7] text-[#14532d]", bar: "bg-[#22c55e]" },
};

const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace(".", ",");

function detail(p: Priority): string {
  const now = p.average === null ? "pas de note" : fmt(p.average);
  const exam =
    p.examInDays === null
      ? ""
      : p.examInDays === 0
        ? " · examen aujourd'hui"
        : p.examInDays === 1
          ? " · examen demain"
          : ` · examen dans ${p.examInDays} j`;
  return `${now} → objectif ${fmt(p.target)}${exam}`;
}

/**
 * « Conseils Revio » as priorities (D-118): every subject, the most urgent first, with a chip, its average against
 * its goal, the next exam and a gauge. Computed by a Revio convention from Notes, never an official method.
 */
export function PrioritiesCard({ priorities }: { priorities: readonly Priority[] }) {
  // Only what needs work (D-118): a subject « ok » is not listed.
  const todo = priorities.filter((p) => p.level !== "ok");
  return (
    <section
      aria-labelledby="priorities-title"
      className="space-y-3 rounded-[28px] border-[1.5px] border-revio-lilac-line bg-card p-5 sm:p-6"
    >
      <RefreshOnReturn />
      <div>
        <h2 id="priorities-title" className="font-heading text-xl font-black">
          Conseils Revio · Priorités
        </h2>
        <p className="text-xs text-revio-text-readable">
          Les matières à travailler, de la plus urgente à la moins urgente. Calcul : convention Revio.
        </p>
      </div>
      {priorities.length === 0 ? (
        <p className="text-sm text-revio-text-readable">
          Ajoute tes matières et tes notes dans{" "}
          <Link href="/notes" className="font-semibold underline underline-offset-4">
            Notes
          </Link>{" "}
          : Revio te dira par quoi commencer.
        </p>
      ) : todo.length === 0 ? (
        <p className="text-sm text-revio-text-readable">
          ✓ Toutes tes matières sont à leur objectif, sans examen proche. Bravo !
        </p>
      ) : (
        <ol className="space-y-2.5">
          {todo.map((p, i) => {
            const look = LEVEL[p.level];
            return (
              <li key={p.id} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="w-5 shrink-0 text-center font-heading text-sm font-black text-revio-text-readable"
                >
                  {i + 1}
                </span>
                <span aria-hidden className="text-xl">
                  {subjectEmoji(p.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-heading text-sm font-bold">{p.name}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${look.chip}`}>
                      {look.label}
                    </span>
                  </div>
                  <p className="truncate text-xs text-revio-text-readable">{detail(p)}</p>
                  <div
                    role="meter"
                    aria-label={`Urgence ${p.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(p.urgency * 100)}
                    className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className={`h-full rounded-full ${look.bar}`}
                      style={{ width: `${p.urgency * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
