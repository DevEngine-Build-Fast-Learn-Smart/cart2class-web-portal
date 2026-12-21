/** Decorative, deterministic barcode drawn from a string. Not scannable. */
export function BarcodeGraphic({
  value,
  className = "",
  color = "currentColor",
}: {
  value: string;
  className?: string;
  color?: string;
}) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  const push = (w: number, gap: number) => {
    bars.push({ x, w });
    x += w + gap;
  };
  push(1, 1);
  push(1, 1);
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    for (let i = 0; i < 4; i++) {
      const w = (code >> i) & 1 ? 2 : 1;
      const gap = (code >> (i + 3)) & 1 ? 2 : 1;
      push(w, gap);
    }
  }
  push(1, 1);
  push(1, 0);

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${x} 40`}
      preserveAspectRatio="none"
      className={className}
    >
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={40} fill={color} />
      ))}
    </svg>
  );
}
