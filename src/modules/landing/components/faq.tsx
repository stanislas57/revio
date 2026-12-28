import { Reveal } from "./reveal";

const QUESTIONS = [
  {
    q: "Comment Revio calcule la note à viser ?",
    a: "Tu choisis un objectif (moyenne générale ou moyenne d'une matière), la matière de la prochaine évaluation, son coefficient et son barème. Revio calcule la note minimale à obtenir. Le calcul porte sur une seule évaluation à la fois : si elle ne suffit pas, il te le dit.",
  },
  {
    q: "Atteindre la note visée garantit-il de valider mon année ?",
    a: "Non. L'objectif est celui que tu fixes, et Revio ne connaît pas les conditions de validation de ta formation : compensation, notes éliminatoires et arrondis ne sont pas pris en compte. Vérifie le règlement de ton établissement.",
  },
  {
    q: "Mes notes sont-elles visibles par mes amis ?",
    a: "Non. Tes matières et tes notes restent privées. Tes amis voient seulement les séances de révision que tu choisis de partager, sans aucune note.",
  },
  {
    q: "Les moyennes calculées sont-elles officielles ?",
    a: "Non. Revio applique une convention simple et commune (notes ramenées sur 20, pondérées par les coefficients). Les règles réelles varient selon les établissements : compare toujours avec le règlement de ta formation.",
  },
  {
    q: "Comment gagne-t-on des XP et une série ?",
    a: "Chaque séance de révision terminée rapporte des XP. Un jour compte dans ta série à partir de quelques minutes de révision terminées. Les XP sont calculés par le serveur, pas par ton navigateur.",
  },
  {
    q: "Puis-je ne pas partager mes séances ?",
    a: "Oui. Tu choisis pour chaque séance si tes amis la voient. Une séance privée n'apparaît nulle part dans leur fil.",
  },
  {
    q: "C'est payant ?",
    a: "Aujourd'hui, rien n'est à payer.",
  },
  {
    q: "Existe-t-il une application mobile ?",
    a: "Revio est une application web qui s'utilise aussi sur téléphone. Des applications iOS et Android pourront venir plus tard.",
  },
];

const DOTS = ["#7b2ff7", "#a99bff", "#7b2ff7", "#a99bff"];

/** The questions, in the brand violet; an answer slides in when it opens (D-106). */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-3xl px-4">
        <h2 id="faq-title" className="landing-display text-center text-4xl sm:text-5xl">
          Questions <em className="landing-gradient-text landing-shimmer not-italic">fréquentes</em>
        </h2>
        <div className="landing-stagger mt-10 space-y-3">
          {QUESTIONS.map(({ q, a }, i) => (
            <details
              key={q}
              className="group rounded-3xl border-2 border-revio-lilac-line bg-white/85 px-5 py-3 shadow-sm backdrop-blur transition-[border-color,box-shadow,transform] open:border-revio-primary open:shadow-[0_16px_36px_-20px_rgb(123_47_247/0.6)] hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none dark:border-white/15 dark:bg-white/5 dark:open:border-[#cdb8ff]"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 rounded-xl text-left font-heading font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: DOTS[i % 4] }}
                />
                <span className="flex-1">{q}</span>
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-revio-primary-light text-xl leading-none text-revio-primary-hover transition-[transform,background-color] duration-300 group-open:rotate-45 group-open:bg-revio-lime group-open:text-revio-midnight motion-reduce:transition-none dark:bg-white/10 dark:text-white"
                >
                  +
                </span>
              </summary>
              <p className="pt-2 pr-2 pb-2 pl-7 text-left text-sm text-revio-text-readable motion-safe:group-open:animate-[landing-rise_0.45s_cubic-bezier(0.2,0.7,0.2,1)_both] dark:text-[#cfc6e6]">
                {a}
              </p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
