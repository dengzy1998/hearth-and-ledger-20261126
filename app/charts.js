// Hearth & Ledger — charts, drawn on canvas with no library.
// A donut shows where the month's money went; bars show month-to-month
// spending. Both read their data from the caller, so they always match the
// figures on the page. Colours come from the category list in data.js.
export function drawDonut(canvas, slices, centerLabel, centerValue) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.clientWidth || 300;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 8;
  const inner = r * 0.62;
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  let angle = -Math.PI / 2;
  if (slices.length === 0) {
    // Nothing spent yet: draw a quiet empty ring instead of a blank hole.
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "#ece9dd";
    ctx.fill();
  }
  for (const s of slices) {
    const sweep = (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    // A thin paper-coloured seam between slices, so neighbours stay readable.
    ctx.strokeStyle = "#fffdf7";
    ctx.lineWidth = 2;
    ctx.stroke();
    angle += sweep;
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#22301f";
  ctx.textAlign = "center";
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillText(centerLabel, cx, cy - 6);
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText(centerValue, cx, cy + 18);
  if (slices.length === 0) {
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillStyle = "#5c6b5a";
    ctx.fillText("No spending yet", cx, cy + 38);
  }
}

export function drawBars(canvas, bars, opts = {}) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 600;
  const height = opts.height || 220;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  if (!bars.length) {
    ctx.fillStyle = "#5c6b5a";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("No months to show yet.", width / 2, height / 2);
    return;
  }
  const max = Math.max(...bars.map((b) => b.value), 1);
  const padLeft = 52;
  const padBottom = 26;
  const padTop = 8;
  const chartH = height - padTop - padBottom;
  const slot = (width - padLeft - 8) / bars.length;
  const barW = Math.min(46, slot * 0.6);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = "#5c6b5a";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const y = padTop + chartH - (v / max) * chartH;
    ctx.strokeStyle = "#e3e0d5";
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - 8, y);
    ctx.stroke();
    ctx.fillText("$" + Math.round(v).toLocaleString(), padLeft - 6, y + 4);
  }
  ctx.textAlign = "center";
  bars.forEach((b, i) => {
    const h = (b.value / max) * chartH;
    const x = padLeft + i * slot + (slot - barW) / 2;
    const y = padTop + chartH - h;
    ctx.fillStyle = b.color || "#2f6b4f";
    ctx.beginPath();
    // roundRect is missing from older browsers — fall back to a plain rect.
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, barW, h, [4, 4, 0, 0]);
    else ctx.rect(x, y, barW, h);
    ctx.fill();
    ctx.fillStyle = "#22301f";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("$" + b.value.toLocaleString(), x + barW / 2, y - 5);
    ctx.fillStyle = "#5c6b5a";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(b.label, x + barW / 2, height - 8);
  });
}

// A chart value that can never go below zero or turn into NaN, so an
// edited plan with a stray value draws a flat bar instead of breaking
// the scale.
function safeValue(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Grouped bars: for each group (needs / wants / savings) two bars stand
// side by side — the pale bar is what the household planned, the solid
// bar is what it actually spent. A group where the solid bar towers over
// the pale one is over budget at a glance; the legend is drawn on the
// canvas itself so the chart still reads in a screenshot with no HTML
// around it.
export function drawGroupedBars(canvas, groups, opts = {}) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 600;
  const height = opts.height || 240;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  if (!groups.length) {
    ctx.fillStyle = "#5c6b5a";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Nothing planned yet.", width / 2, height / 2);
    return;
  }
  const max = Math.max(...groups.flatMap((g) => [safeValue(g.planned), safeValue(g.spent)]), 1);
  const padLeft = 56;
  const padBottom = 30;
  const padTop = 30;
  const chartH = height - padTop - padBottom;
  const slot = (width - padLeft - 10) / groups.length;
  const barW = Math.min(34, slot * 0.28);
  const gap = 6;
  // Gridlines with dollar labels, same rhythm as the monthly bars.
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = "#5c6b5a";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const y = padTop + chartH - (v / max) * chartH;
    ctx.strokeStyle = "#e3e0d5";
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - 10, y);
    ctx.stroke();
    ctx.fillText("$" + Math.round(v).toLocaleString(), padLeft - 6, y + 4);
  }
  // Legend, top right: pale square = planned, green square = spent.
  ctx.textAlign = "left";
  ctx.font = "12px system-ui, sans-serif";
  const legendX = width - 150;
  ctx.fillStyle = "#cfd8c2";
  ctx.fillRect(legendX, 8, 12, 12);
  ctx.fillStyle = "#22301f";
  ctx.fillText("Planned", legendX + 17, 18);
  ctx.fillStyle = "#2f6b4f";
  ctx.fillRect(legendX + 78, 8, 12, 12);
  ctx.fillStyle = "#22301f";
  ctx.fillText("Spent", legendX + 95, 18);
  groups.forEach((g, i) => {
    const pairW = barW * 2 + gap;
    const x0 = padLeft + i * slot + (slot - pairW) / 2;
    const pairs = [
      { value: safeValue(g.planned), color: "#cfd8c2" },
      { value: safeValue(g.spent), color: "#2f6b4f" },
    ];
    pairs.forEach((b, j) => {
      const h = (b.value / max) * chartH;
      const x = x0 + j * (barW + gap);
      const y = padTop + chartH - h;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, barW, Math.max(h, 1), [4, 4, 0, 0]);
      else ctx.rect(x, y, barW, Math.max(h, 1));
      ctx.fill();
      ctx.fillStyle = "#22301f";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("$" + Math.round(b.value).toLocaleString(), x + barW / 2, y - 5);
    });
    ctx.fillStyle = "#22301f";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(g.label, x0 + pairW / 2, height - 8);
  });
}
