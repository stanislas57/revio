import { contrastPairs, THEMES, type ThemeName } from "./theme";

/** The two themes side by side, each with its brand colours on the background and its measured contrasts. */
export function ThemeDemo() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {(["light", "dark"] as ThemeName[]).map((name) => {
        const t = THEMES[name];
        return (
          <figure
            key={name}
            className="space-y-4 overflow-hidden rounded-[28px] border p-5"
            style={{
              background: `linear-gradient(180deg, ${t.bgTop} 0%, ${t.bgBottom} 100%)`,
              borderColor: t.line,
              color: t.text,
            }}
          >
            <figcaption className="font-heading text-lg font-bold">
              {name === "light" ? "Clair" : "Sombre"}
            </figcaption>
            <p className="text-sm" style={{ color: t.muted }}>
              Fond : {t.bgTop} en haut → {t.bgBottom} en bas
            </p>
            <div className="flex flex-wrap gap-2">
              <span
                className="rounded-full px-4 py-2 text-sm font-bold text-white"
                style={{ background: t.violetFill }}
              >
                Violet
              </span>
              <span
                className="rounded-full px-4 py-2 text-sm font-bold text-white"
                style={{ background: "#c0157a" }}
              >
                Magenta
              </span>
              <span
                className="rounded-full px-4 py-2 text-sm font-bold"
                style={{ background: t.lime, color: t.ink }}
              >
                Citron
              </span>
              <span
                className="rounded-full px-4 py-2 text-sm font-bold text-white"
                style={{ background: t.deep }}
              >
                Violet profond
              </span>
            </div>
            <div className="rounded-2xl p-4" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
              <p className="font-semibold">Une carte sur ce fond</p>
              <p className="text-sm" style={{ color: t.muted }}>
                Texte secondaire, <span style={{ color: t.violetText, fontWeight: 600 }}>un lien violet</span>{" "}
                et <span style={{ color: t.magentaText, fontWeight: 600 }}>un accent magenta</span>.
              </p>
            </div>
            <table className="w-full text-left text-xs">
              <caption className="sr-only">
                Contrastes mesurés, thème {name === "light" ? "clair" : "sombre"}
              </caption>
              <thead>
                <tr style={{ color: t.muted }}>
                  <th className="py-1 font-semibold">Paire</th>
                  <th className="py-1 text-right font-semibold">Contraste</th>
                </tr>
              </thead>
              <tbody>
                {contrastPairs(t).map((p) => (
                  <tr key={p.label} className="border-t" style={{ borderColor: t.line }}>
                    <td className="py-1.5 pr-2">
                      <span
                        aria-hidden
                        className="mr-2 inline-flex size-5 items-center justify-center rounded align-middle text-[10px] font-bold"
                        style={{ background: p.bg, color: p.fg, border: `1px solid ${t.line}` }}
                      >
                        Aa
                      </span>
                      {p.label}
                    </td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {p.ratio.toLocaleString("fr-FR")}:1 {p.ratio >= p.min ? "✓ AA" : "✗"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        );
      })}
    </div>
  );
}
