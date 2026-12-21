import * as d3 from 'd3';

/** NWS N0Q reflectivity stops used by the radar legend. */
export const DBZ_STOPS = [
  [5, '#04e9e7'],
  [20, '#02fd02'],
  [35, '#fdf802'],
  [50, '#fd0000'],
  [65, '#f800fd'],
  [75, '#fdfdfd'],
];

const RADAR_PAD = { top: 12, right: 12, bottom: 38, left: 32 };

function boundsCorners(bounds) {
  return {
    type: 'MultiPoint',
    coordinates: [
      [bounds.west, bounds.south],
      [bounds.east, bounds.south],
      [bounds.east, bounds.north],
      [bounds.west, bounds.north],
    ],
  };
}

function seriesNums(values) {
  return (values ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
}

function seriesDomain(nums) {
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  if (max <= 0 && min >= 0) return [0, 1];
  if (min >= 0 && (min === 0 || min / max <= 0.35)) return [0, max || 1];
  const pad = (max - min) * 0.2 || Math.abs(max) * 0.05 || 1;
  return [min - pad, max + pad];
}

function formatBarValue(value) {
  if (Number.isInteger(value)) return String(value);
  return Math.abs(value) >= 10 ? value.toFixed(1) : value.toFixed(2);
}

function chartTip(svg) {
  return svg.parentElement?.querySelector('.chart-tip') ?? null;
}

function hideChartTip(svg) {
  const tip = chartTip(svg);
  if (!tip) return;
  tip.hidden = true;
  tip.textContent = '';
}

function placeChartTip(svg, event) {
  const tip = chartTip(svg);
  const host = svg.parentElement;
  if (!tip || !host) return;
  const [x, y] = d3.pointer(event, host);
  const left = Math.max(28, Math.min(host.clientWidth - 28, x));
  tip.style.left = `${left}px`;
  tip.style.top = `${Math.max(18, y)}px`;
}

function bindBarHover(svg, bars, unit) {
  const tip = chartTip(svg);
  hideChartTip(svg);
  bars
    .style('cursor', 'pointer')
    .on('pointerenter', function onEnter(event, value) {
      bars.classed('is-hover', false);
      d3.select(this).classed('is-hover', true);
      if (!tip) return;
      tip.hidden = false;
      tip.textContent = unit ? `${formatBarValue(value)} ${unit}` : formatBarValue(value);
      placeChartTip(svg, event);
    })
    .on('pointermove', (event) => placeChartTip(svg, event))
    .on('pointerleave', () => {
      bars.classed('is-hover', false);
      hideChartTip(svg);
    });
}

/** Fit an EPSG:4326 radar raster onto a D3 equirectangular map. */
export function radarFrame(bounds, width = 320, height = 210, pad = RADAR_PAD) {
  const projection = d3.geoEquirectangular().fitExtent(
    [[pad.left, pad.top], [width - pad.right, height - pad.bottom]],
    boundsCorners(bounds),
  );
  const nw = projection([bounds.west, bounds.north]);
  const se = projection([bounds.east, bounds.south]);
  return {
    projection,
    pad,
    width,
    height,
    image: {
      x: nw[0],
      y: nw[1],
      width: se[0] - nw[0],
      height: se[1] - nw[1],
    },
  };
}

function gratStep(bounds) {
  const span = Math.max(bounds.east - bounds.west, bounds.north - bounds.south);
  if (span > 0.5) return 0.2;
  if (span > 0.2) return 0.1;
  return 0.05;
}

function paintEchoNote(svg, imageUrl) {
  const note = svg.querySelector('.radar-note');
  if (!note || !imageUrl) return;
  const probe = new Image();
  probe.crossOrigin = 'anonymous';
  probe.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = probe.naturalWidth;
      canvas.height = probe.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(probe, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let echoes = false;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 8) {
          echoes = true;
          break;
        }
      }
      note.textContent = echoes ? 'Reflectivity (dBZ)' : 'No precipitation echoes';
    } catch {
      note.textContent = 'Reflectivity (dBZ)';
    }
  };
  probe.src = imageUrl;
}

/** D3 barplot for a numeric live series. */
export function barChart(svg, values, nowIndex, unit = '') {
  const nums = seriesNums(values);
  const width = 220;
  const height = 56;
  const root = d3.select(svg);
  root.selectAll('*').remove();
  hideChartTip(svg);
  root.attr('viewBox', `0 0 ${width} ${height}`).attr('preserveAspectRatio', 'none');
  if (!nums.length) return;
  const x = d3.scaleBand().domain(nums.map((_, i) => i)).range([2, width - 2]).padding(0.18);
  const y = d3.scaleLinear().domain(seriesDomain(nums)).range([height - 2, 2]);
  const live = Number.isInteger(nowIndex) ? nowIndex : nums.length - 1;
  const baseline = y(Math.max(0, y.domain()[0]));
  const bars = root.append('g')
    .selectAll('rect')
    .data(nums)
    .join('rect')
    .attr('class', (_, i) => (i === live ? 'bar now' : 'bar'))
    .attr('x', (_, i) => x(i))
    .attr('width', x.bandwidth())
    .attr('y', (v) => (v === 0 && y.domain()[0] === 0 ? baseline : Math.min(y(v), baseline - 2)))
    .attr('height', (v) => {
      if (v === 0 && y.domain()[0] === 0) return 0;
      return Math.max(2, baseline - y(v));
    })
    .attr('rx', 2);
  bindBarHover(svg, bars, unit);
}

/** D3 geographic map of the NEXRAD composite over the city bounds. */
export function radarChart(svg, { image, bounds, width = 320, height = 210 } = {}) {
  const root = d3.select(svg);
  root.selectAll('*').remove();
  if (!bounds || !image) return;
  const frame = radarFrame(bounds, width, height);
  const path = d3.geoPath(frame.projection);
  root
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('preserveAspectRatio', 'xMidYMid meet')
    .attr('role', 'img')
    .attr('aria-label', 'NEXRAD reflectivity map');
  root.append('rect')
    .attr('width', width)
    .attr('height', height)
    .attr('rx', 14)
    .attr('fill', '#f4f7fb');
  root.append('image')
    .attr('href', image)
    .attr('x', frame.image.x)
    .attr('y', frame.image.y)
    .attr('width', frame.image.width)
    .attr('height', frame.image.height)
    .attr('preserveAspectRatio', 'none');
  const step = gratStep(bounds);
  root.append('path')
    .datum(d3.geoGraticule().extent([[bounds.west, bounds.south], [bounds.east, bounds.north]]).step([step, step])())
    .attr('class', 'radar-grat')
    .attr('d', path)
    .attr('fill', 'none')
    .attr('stroke', '#94a3b8')
    .attr('stroke-width', 0.6)
    .attr('stroke-opacity', 0.7);
  root.append('rect')
    .attr('class', 'radar-bounds')
    .attr('x', frame.image.x)
    .attr('y', frame.image.y)
    .attr('width', frame.image.width)
    .attr('height', frame.image.height)
    .attr('fill', 'none')
    .attr('stroke', '#1d4ed8')
    .attr('stroke-width', 1.2);
  const lon = d3.format('.2f');
  root.append('text')
    .attr('x', frame.image.x)
    .attr('y', height - 24)
    .attr('fill', '#64748b')
    .attr('font-size', 9)
    .text(`${lon(bounds.west)}°`);
  root.append('text')
    .attr('x', frame.image.x + frame.image.width)
    .attr('y', height - 24)
    .attr('text-anchor', 'end')
    .attr('fill', '#64748b')
    .attr('font-size', 9)
    .text(`${lon(bounds.east)}°`);
  root.append('text')
    .attr('class', 'radar-note')
    .attr('x', frame.pad.left)
    .attr('y', height - 12)
    .attr('fill', '#475569')
    .attr('font-size', 10)
    .text('Reflectivity (dBZ)');
  const legend = root.append('g').attr('transform', `translate(${width - 118}, ${height - 16})`);
  DBZ_STOPS.forEach((row, i) => {
    legend.append('rect')
      .attr('x', i * 12)
      .attr('y', -8)
      .attr('width', 12)
      .attr('height', 6)
      .attr('fill', row[1])
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 0.4);
  });
  legend.append('text')
    .attr('x', 0)
    .attr('y', 0)
    .attr('fill', '#64748b')
    .attr('font-size', 8)
    .text('5');
  legend.append('text')
    .attr('x', DBZ_STOPS.length * 12)
    .attr('y', 0)
    .attr('text-anchor', 'end')
    .attr('fill', '#64748b')
    .attr('font-size', 8)
    .text('75');
  paintEchoNote(svg, image);
}
