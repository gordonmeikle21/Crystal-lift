// Lightweight, crisp responsive SVG charts for lift progression

import { formatKg } from './engine.js';

export function renderTrendChartSvg(points, metric = 'topWeight') {
  if (!points || points.length === 0) {
    return `
      <div class="chart-empty">
        <p>Log your first session for this lift to unlock trend charts.</p>
      </div>
    `;
  }

  const width = 340;
  const height = 172;
  const pad = { top: 22, right: 20, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const values = points.map((p) => Number(p[metric] || 0));
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin;
  const minVal = spread === 0 ? Math.max(0, rawMin - Math.max(2, rawMin * 0.2)) : Math.max(0, rawMin - spread * 0.18);
  const maxVal = spread === 0 ? rawMax + Math.max(2, rawMax * 0.2) : rawMax + spread * 0.18;
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? pad.left + plotW / 2
        : pad.left + (i / (points.length - 1)) * plotW;
    const val = Number(p[metric] || 0);
    const y = pad.top + plotH - ((val - minVal) / range) * plotH;
    return { x, y, val, point: p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.5, 1].map((t) => {
    const val = minVal + t * range;
    const y = pad.top + plotH - t * plotH;
    return { val, y };
  });

  const unit = metric === 'totalReps' ? 'reps' : 'kg';
  const shortDate = (d) => {
    if (!d) return '';
    const parts = d.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : d;
  };

  return `
    <svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Lift progression chart">
      <defs>
        <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent-bright)" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="var(--accent-bright)" stop-opacity="0.0"/>
        </linearGradient>
      </defs>

      ${yTicks
        .map(
          (tick) => `
          <line x1="${pad.left}" y1="${tick.y.toFixed(1)}" x2="${width - pad.right}" y2="${tick.y.toFixed(1)}" class="chart-grid" />
          <text x="${pad.left - 8}" y="${(tick.y + 4).toFixed(1)}" text-anchor="end" class="chart-axis-text">${formatKg(Math.round(tick.val))}</text>
        `
        )
        .join('')}

      ${areaPath ? `<path d="${areaPath}" fill="url(#chartAreaGrad)" />` : ''}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="var(--accent-bright)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ''}

      ${coords
        .map((c, idx) => {
          const isLast = idx === coords.length - 1;
          const showLabel = coords.length <= 6 || idx === 0 || isLast || idx % Math.ceil(coords.length / 4) === 0;
          return `
            <g>
              <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${isLast ? 5.5 : 4}" class="chart-dot ${isLast ? 'latest' : ''}" />
              ${
                showLabel
                  ? `<text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" class="chart-val-label">${formatKg(c.val)}${isLast ? ` ${unit}` : ''}</text>`
                  : ''
              }
              ${
                showLabel
                  ? `<text x="${c.x.toFixed(1)}" y="${height - 6}" text-anchor="middle" class="chart-axis-text">${shortDate(c.point.date)}</text>`
                  : ''
              }
            </g>
          `;
        })
        .join('')}
    </svg>
  `;
}
