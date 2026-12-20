/** Map a numeric series onto an SVG sparkline path. */
export function sparkPath(values, width = 168, height = 36, pad = 3) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return { d: '', area: '', last: null, min: 0, max: 0 };
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const pts = nums.map((v, i) => {
    const x = pad + (nums.length === 1 ? innerW / 2 : (i / (nums.length - 1)) * innerW);
    const y = pad + (1 - (v - min) / span) * innerH;
    return [x, y];
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const first = pts[0];
  const area = `${d} L${last[0].toFixed(1)} ${(height - pad).toFixed(1)} L${first[0].toFixed(1)} ${(height - pad).toFixed(1)} Z`;
  return { d, area, last, min, max };
}
