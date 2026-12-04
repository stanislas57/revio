"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartFigure, DataTable } from "@/modules/focus/components/stats/chart-figure";
import type { TrafficDay } from "../domain/stats";

const HEIGHT = 240;
const AXIS = { fill: "var(--muted-foreground)", fontSize: 12 } as const;
const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const fmt = (day: string, f: Intl.DateTimeFormat) => f.format(new Date(`${day}T00:00:00Z`));

/** Page views per day: one series (all views), members and visitors detailed in the tooltip and the table. */
export function TrafficChart({ days }: { days: readonly TrafficDay[] }) {
  const data = days.map((d) => ({ ...d, label: fmt(d.day, shortDay) }));
  const first = days[0];
  const last = days.at(-1);
  const range = first && last ? `du ${fmt(first.day, shortDay)} au ${fmt(last.day, shortDay)}` : "";
  return (
    <ChartFigure
      title="Pages vues par jour"
      description={`Toutes les pages affichées ${range}, membres connectés et visiteurs. Les fondateurs ne sont pas comptés.`}
      alt={`Graphique en barres des pages vues par jour ${range}. Les valeurs sont dans le tableau.`}
      table={
        <DataTable
          caption="Pages vues par jour"
          headers={["Jour", "Pages vues", "Par des membres", "Par des visiteurs", "Membres actifs"]}
          rows={days.map((d) => [
            fmt(d.day, longDay),
            d.views,
            d.member_views,
            d.visitor_views,
            d.active_members,
          ])}
        />
      }
    >
      <ResponsiveContainer width="100%" height={HEIGHT} initialDimension={{ width: 320, height: HEIGHT }}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={18} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as (TrafficDay & { label: string }) | undefined;
              if (!active || !d) return null;
              return (
                <div className="rounded-lg border bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-sm">
                  <p className="font-medium">{fmt(d.day, longDay)}</p>
                  <p className="tabular-nums">{d.views} pages vues</p>
                  <p className="text-muted-foreground tabular-nums">
                    {d.member_views} membres · {d.visitor_views} visiteurs · {d.active_members} membres actifs
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="views" fill="var(--brand)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFigure>
  );
}
