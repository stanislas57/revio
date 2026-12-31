import { SYMBOL } from "@/components/revio/symbol";

/**
 * The Revio icon for the home screen and the browser tab (D-151): the « Formes » symbol, full bleed. `padding` shrinks
 * the shapes only (the ink square still fills the icon), so they stay in the safe zone of a maskable icon (Android
 * crops it to a circle or a squircle).
 */
export function AppIconArt({ size, padding = 0 }: { size: number; padding?: number }) {
  const scale = (size - padding * 2) / size;
  const offset = (100 - 100 * scale) / 2;
  return (
    <div style={{ width: size, height: size, display: "flex", background: SYMBOL.ink }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <g transform={`translate(${offset} ${offset}) scale(${scale})`}>
          <rect x="25" y="20" width="19" height="60" fill={SYMBOL.bar} />
          <path d="M48 20H60A15.5 15.5 0 0 1 60 51H48Z" fill={SYMBOL.coral} />
          <path d="M48 55A25 25 0 0 1 73 80H48Z" fill={SYMBOL.blue} />
        </g>
      </svg>
    </div>
  );
}
