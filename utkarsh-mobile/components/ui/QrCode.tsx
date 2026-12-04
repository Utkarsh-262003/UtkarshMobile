/**
 * A deterministic QR-style pattern for sample eSIM codes. It is decorative:
 * it does not encode real data, so the label says "sample".
 */
export function QrCode({ value, size = 160, label = "Sample eSIM activation code" }: { value: string; size?: number; label?: string }) {
  let seed = 0;
  for (const c of value) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
  seed = seed || 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const N = 25;
  const cells: string[] = [];
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inFinder(x, y) && rnd() > 0.52) cells.push(`M${x} ${y}h1v1h-1z`);
  const finder = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return (
    <svg width={size} height={size} viewBox={`-2 -2 ${N + 4} ${N + 4}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={N + 4} height={N + 4} fill="#f6f3ec" />
      <path d={finder(0, 0) + finder(N - 7, 0) + finder(0, N - 7)} fill="#1c1915" fillRule="evenodd" />
      <path d={cells.join("")} fill="#1c1915" />
    </svg>
  );
}
