/** Map a numeric series onto an SVG sparkline path. */
export function sparkPath(values, width = 168, height = 36, pad = 3) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return { d: '', area: '', last: null, min: 0, max: 0 };
  const scale = seriesScale(nums);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const pts = nums.map((v, i) => {
    const x = pad + (nums.length === 1 ? innerW / 2 : (i / (nums.length - 1)) * innerW);
    const y = pad + (1 - frac(v, scale)) * innerH;
    return [x, y];
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const first = pts[0];
  const area = `${d} L${last[0].toFixed(1)} ${(height - pad).toFixed(1)} L${first[0].toFixed(1)} ${(height - pad).toFixed(1)} Z`;
  return { d, area, last, min: scale.min, max: scale.max };
}

function seriesScale(nums) {
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (max <= 0 && min >= 0) return { min, max, lo: 0, hi: 1, zero: true };
  if (min >= 0 && (min === 0 || min / max <= 0.35)) return { min, max, lo: 0, hi: max || 1, zero: true };
  const pad = (max - min) * 0.2 || Math.abs(max) * 0.05 || 1;
  return { min, max, lo: min - pad, hi: max + pad, zero: false };
}

function frac(v, scale) {
  const span = scale.hi - scale.lo || 1;
  return Math.max(0, Math.min(1, (v - scale.lo) / span));
}

/** Place a numeric series as histogram bars. `nowIndex` marks the live reading. */
export function barRects(values, width = 220, height = 56, pad = 2, nowIndex) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return [];
  const scale = seriesScale(nums);
  const gap = 3;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const barW = Math.max(3, (innerW - gap * (nums.length - 1)) / nums.length);
  const live = Number.isInteger(nowIndex) ? nowIndex : nums.length - 1;
  return nums.map((v, i) => {
    const raw = frac(v, scale) * innerH;
    const h = v === 0 && scale.lo === 0 ? 0 : Math.max(raw, v === scale.min && !scale.zero ? 6 : 2);
    return {
      x: pad + i * (barW + gap),
      y: pad + innerH - h,
      w: barW,
      h,
      now: i === live,
    };
  });
}

export function seriesMeter(value, values) {
  const nums = (values ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (typeof value !== 'number' || !Number.isFinite(value) || !nums.length) return 18;
  const scale = seriesScale(nums.includes(value) ? nums : [...nums, value]);
  return Math.max(8, Math.min(100, frac(value, scale) * 100));
}
