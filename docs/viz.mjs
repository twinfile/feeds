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

function bindBarHover(svg, bars, unit, tips = []) {
  const tip = chartTip(svg);
  hideChartTip(svg);
  bars
    .style('cursor', 'pointer')
    .on('pointerenter', function onEnter(event, value) {
      bars.classed('is-hover', false);
      d3.select(this).classed('is-hover', true);
      if (!tip) return;
      tip.hidden = false;
      const i = bars.nodes().indexOf(this);
      const named = tips[i];
      const amount = unit ? `${formatBarValue(value)} ${unit}` : formatBarValue(value);
      tip.textContent = named ? `${named} · ${amount}` : amount;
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

function chartSize(svg, fallbackW, fallbackH) {
  return {
    width: Math.max(fallbackW, Math.round(svg.clientWidth) || fallbackW),
    height: Math.max(fallbackH, Math.round(svg.clientHeight) || fallbackH),
  };
}

function barRadius(width, height) {
  return Math.max(0, Math.min(8, width / 2, height / 2));
}

const AXIS = '#d1d5db';
const AXIS_TEXT = '#9ca3af';

function defaultAxis(count, nowIndex) {
  const labels = Array.from({ length: count }, () => '');
  if (!count) return labels;
  if (nowIndex === 0) {
    labels[0] = 'now';
    if (count > 1) labels[count - 1] = String(count - 1);
    return labels;
  }
  labels[0] = '1';
  labels[count - 1] = nowIndex === count - 1 ? 'now' : String(count);
  return labels;
}

function paintBarAxes(root, x, y, width, height, left, right, bottom, labels) {
  const ticks = y.ticks(3);
  root.append('g')
    .attr('class', 'grid')
    .selectAll('line')
    .data(ticks)
    .join('line')
    .attr('x1', left)
    .attr('x2', width - right)
    .attr('y1', (tick) => y(tick))
    .attr('y2', (tick) => y(tick))
    .attr('stroke', '#e5e7eb');
  const yAxis = d3.axisLeft(y).ticks(3).tickSize(0).tickPadding(4).tickFormat(formatBarValue);
  const yGroup = root.append('g')
    .attr('class', 'axis axis-y')
    .attr('transform', `translate(${left},0)`)
    .call(yAxis);
  yGroup.select('.domain').attr('stroke', AXIS);
  yGroup.selectAll('text').attr('fill', AXIS_TEXT).attr('font-size', 9);
  root.append('line')
    .attr('class', 'axis axis-x')
    .attr('x1', left)
    .attr('x2', width - right)
    .attr('y1', height - bottom)
    .attr('y2', height - bottom)
    .attr('stroke', AXIS);
  root.append('g')
    .attr('class', 'axis axis-x-labels')
    .selectAll('text')
    .data(labels)
    .join('text')
    .attr('x', (_, i) => x(i) + x.bandwidth() / 2)
    .attr('y', height - 4)
    .attr('text-anchor', 'middle')
    .attr('fill', AXIS_TEXT)
    .attr('font-size', 9)
    .text((label) => label);
}

/** D3 barplot for a numeric live series. */
export function barChart(svg, values, nowIndex, unit = '', axis = [], tips = []) {
  const nums = seriesNums(values);
  const { width, height } = chartSize(svg, 220, 56);
  const left = 32;
  const right = 12;
  const top = 14;
  const bottom = 20;
  const root = d3.select(svg);
  root.selectAll('*').remove();
  hideChartTip(svg);
  root.attr('viewBox', `0 0 ${width} ${height}`).attr('preserveAspectRatio', 'xMidYMid meet');
  if (!nums.length) return;
  const live = Number.isInteger(nowIndex) ? nowIndex : nums.length - 1;
  const labels = axis.length ? nums.map((_, i) => axis[i] ?? '') : defaultAxis(nums.length, live);
  const x = d3.scaleBand().domain(nums.map((_, i) => i)).range([left, width - right]).padding(0.32);
  const y = d3.scaleLinear().domain(seriesDomain(nums)).range([height - bottom, top]);
  const baseline = y(Math.max(0, y.domain()[0]));
  paintBarAxes(root, x, y, width, height, left, right, bottom, labels);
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
    .attr('rx', function barRx() {
      return barRadius(+this.getAttribute('width'), +this.getAttribute('height'));
    })
    .attr('ry', function barRy() {
      return barRadius(+this.getAttribute('width'), +this.getAttribute('height'));
    });
  bindBarHover(svg, bars, unit, tips);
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
    .attr('stroke', '#d1d5db')
    .attr('stroke-width', 0.6)
    .attr('stroke-opacity', 0.7);
  root.append('rect')
    .attr('class', 'radar-bounds')
    .attr('x', frame.image.x)
    .attr('y', frame.image.y)
    .attr('width', frame.image.width)
    .attr('height', frame.image.height)
    .attr('rx', 10)
    .attr('ry', 10)
    .attr('fill', 'none')
    .attr('stroke', '#1d4ed8')
    .attr('stroke-width', 1.2);
  const lon = d3.format('.2f');
  const lat = d3.format('.2f');
  root.append('g').attr('class', 'axis axis-x')
    .append('line')
    .attr('x1', frame.image.x)
    .attr('x2', frame.image.x + frame.image.width)
    .attr('y1', frame.image.y + frame.image.height)
    .attr('y2', frame.image.y + frame.image.height)
    .attr('stroke', '#d1d5db');
  root.append('g').attr('class', 'axis axis-y')
    .append('line')
    .attr('x1', frame.image.x)
    .attr('x2', frame.image.x)
    .attr('y1', frame.image.y)
    .attr('y2', frame.image.y + frame.image.height)
    .attr('stroke', '#d1d5db');
  root.append('text')
    .attr('x', frame.image.x)
    .attr('y', height - 24)
    .attr('fill', '#9ca3af')
    .attr('font-size', 9)
    .text(`${lon(bounds.west)}°`);
  root.append('text')
    .attr('x', frame.image.x + frame.image.width)
    .attr('y', height - 24)
    .attr('text-anchor', 'end')
    .attr('fill', '#9ca3af')
    .attr('font-size', 9)
    .text(`${lon(bounds.east)}°`);
  root.append('text')
    .attr('x', 4)
    .attr('y', frame.image.y + 8)
    .attr('fill', '#9ca3af')
    .attr('font-size', 9)
    .text(`${lat(bounds.north)}°`);
  root.append('text')
    .attr('x', 4)
    .attr('y', frame.image.y + frame.image.height)
    .attr('fill', '#9ca3af')
    .attr('font-size', 9)
    .text(`${lat(bounds.south)}°`);
  root.append('text')
    .attr('class', 'radar-note')
    .attr('x', frame.pad.left)
    .attr('y', height - 12)
    .attr('fill', '#9ca3af')
    .attr('font-size', 10)
    .text('Reflectivity (dBZ)');
  const legend = root.append('g').attr('transform', `translate(${width - 118}, ${height - 16})`);
  DBZ_STOPS.forEach((row, i) => {
    legend.append('rect')
      .attr('x', i * 12)
      .attr('y', -8)
      .attr('width', 12)
      .attr('height', 6)
      .attr('rx', 2)
      .attr('ry', 2)
      .attr('fill', row[1])
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 0.4);
  });
  legend.append('text')
    .attr('x', 0)
    .attr('y', 0)
    .attr('fill', '#9ca3af')
    .attr('font-size', 8)
    .text('5');
  legend.append('text')
    .attr('x', DBZ_STOPS.length * 12)
    .attr('y', 0)
    .attr('text-anchor', 'end')
    .attr('fill', '#9ca3af')
    .attr('font-size', 8)
    .text('75');
  paintEchoNote(svg, image);
}
