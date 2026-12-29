import Link from "next/link";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import type { Priority, PriorityLevel } from "../domain/tonight";
import { RefreshOnReturn } from "./refresh-on-return";

const LEVEL: Record<PriorityLevel, { label: string; chip: string; bar: string }> = {
  // Forêt marine, version « Menthe » (D-121): only « urgent » stays warm (soft coral), to stand out.
  urgent: { label: "🔥 urgent", chip: "bg-[#ffe0d6] text-[#9b3412]", bar: "bg-[#f07b55]" },
  soon: { label: "bientôt", chip: "bg-[#d9f0e9] text-[#12503d]", bar: "bg-[#3fa88a]" },
  ok: { label: "✓ ok", chip: "bg-[#d9f0e9] text-[#12503d]", bar: "bg-[#3fa88a]" },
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
      className="space-y-3 rounded-[28px] border-[1.5px] border-[#c9e8dc] bg-[#e3f2ed] p-5 text-[#0a3734] sm:p-6 dark:border-[#1d4a42] dark:bg-[#0f2f2b] dark:text-[#e3f2ed]"
    >
      <RefreshOnReturn />
      <div>
        <h2 id="priorities-title" className="font-heading text-xl font-black">
          Conseils Revio · Priorités
        </h2>
        <p className="text-xs text-[#3e6965] dark:text-[#a9d6c8]">
          Les matières à travailler, de la plus urgente à la moins urgente. Calcul : convention Revio.
        </p>
      </div>
      {priorities.length === 0 ? (
        <p className="text-sm text-[#3e6965] dark:text-[#a9d6c8]">
          Ajoute tes matières et tes notes dans{" "}
          <Link href="/notes" className="font-semibold underline underline-offset-4">
            Notes
          </Link>{" "}
          : Revio te dira par quoi commencer.
        </p>
      ) : todo.length === 0 ? (
        <p className="text-sm text-[#3e6965] dark:text-[#a9d6c8]">
          ✓ Toutes tes matières sont à leur objectif, sans examen proche. Bravo !
        </p>
      ) : (
        <ol className="space-y-2.5">
          {todo.map((p, i) => {
            const look = LEVEL[p.level];
            return (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 dark:bg-white/8"
              >
                <span
                  aria-hidden
                  className="w-5 shrink-0 text-center font-heading text-sm font-black text-[#3e6965] dark:text-[#a9d6c8]"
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
                  <p className="truncate text-xs text-[#3e6965] dark:text-[#a9d6c8]">{detail(p)}</p>
                  <div
                    role="meter"
                    aria-label={`Urgence ${p.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(p.urgency * 100)}
                    className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#e3f2ed] dark:bg-white/12"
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
