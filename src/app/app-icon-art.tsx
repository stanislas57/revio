/**
 * The Revio mark for the home screen (D-137): the « R » in a lime ring on the deep sea green of the app, as in the
 * header. `padding` keeps the mark inside the safe zone of a maskable icon (Android crops it to a circle or a squircle).
 */
export function AppIconArt({ size, padding = 0 }: { size: number; padding?: number }) {
  const inner = size - padding * 2;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(150deg, #14806b 0%, #0b4c46 60%, #073a36 100%)",
      }}
    >
      <div
        style={{
          width: inner * 0.62,
          height: inner * 0.62,
          borderRadius: "50%",
          border: `${Math.round(inner * 0.06)}px solid #aef368`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* The « R », drawn as a thick rounded stroke: sharp at every size, no font to load. */}
        <svg width={inner * 0.34} height={inner * 0.34} viewBox="0 0 100 100">
          <path
            d="M28 88 V14 H54 a19 19 0 0 1 0 38 H28 M52 52 L74 88"
            fill="none"
            stroke="#ffffff"
            strokeWidth={15}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
