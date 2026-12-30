import { SettingsFold } from "./settings-fold";
import { AccountActions } from "./account-actions";
import { AUDIENCE_TITLES, groupByAudience, MY_DATA, NOT_COLLECTED } from "../domain/my-data";

/** "Mes données": what is kept, who sees it, and the export / account deletion actions. */
export function MyData({ bare = false }: { bare?: boolean }) {
  const body = (
    <>
      <p className="text-sm text-revio-text-readable">
        Ce que Revio garde sur toi et ce que voient les autres, en clair. {NOT_COLLECTED}
      </p>
      <div className="space-y-6">
        {groupByAudience(MY_DATA).map(({ audience, items }) => (
          <section key={audience} aria-labelledby={`data-${audience}`} className="space-y-2">
            <h3 id={`data-${audience}`} className="text-sm font-semibold">
              {AUDIENCE_TITLES[audience]}
            </h3>
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item.id} className="rounded-lg border px-3 py-2 text-sm">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-muted-foreground">{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section aria-labelledby="data-actions" className="space-y-3">
          <h3 id="data-actions" className="text-sm font-semibold">
            Récupérer ou supprimer mes données
          </h3>
          <AccountActions />
        </section>
      </div>
    </>
  );
  // Inside « Confidentialité » (D-136): a titled part of the group instead of a fold of its own.
  if (bare) {
    return (
      <section id="mes-donnees" aria-labelledby="mes-donnees-title" className="scroll-mt-20 space-y-4">
        <h3 id="mes-donnees-title" className="font-heading text-base font-bold">
          Mes données
        </h3>
        {body}
      </section>
    );
  }
  return (
    <SettingsFold id="mes-donnees" title="Mes données" hint="Ce que Revio garde sur toi">
      {body}
    </SettingsFold>
  );
}
