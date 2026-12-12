/**
 * ALIMXL Advanced Formula Module 14 - Batch 6 (ETS forecasting)
 *
 * Excel functions: FORECAST.ETS, FORECAST.ETS.CONFINT,
 * FORECAST.ETS.SEASONALITY, FORECAST.ETS.STAT
 *
 * This is a transparent Holt-Winters additive (AAA) approximation, not a
 * byte-for-byte clone of Excel's closed-source ETS optimiser. Parameters are
 * selected by a small grid search over alpha, beta and gamma. Results can
 * differ slightly from Excel, especially with automatic seasonality.
 */

const NUM_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);
const DAY = 86400000;

const fail = (code) => { throw new Error(code); };

function toNumber(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  if (typeof value === "boolean") fail("#VALUE!");
  const text = String(value ?? "").trim();
  if (!NUM_RE.test(text)) fail("#VALUE!");
  return Number(text);
}

function toSerial(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("#NUM!");
    return value;
  }
  const text = String(value ?? "").trim();
  if (NUM_RE.test(text)) return Number(text);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (iso) return Math.round((Date.UTC(+iso[1], +iso[2] - 1, +iso[3]) - EXCEL_EPOCH_MS) / DAY);
  if (us) return Math.round((Date.UTC(+us[3], +us[1] - 1, +us[2]) - EXCEL_EPOCH_MS) / DAY);
  fail("#VALUE!");
}

function column(helpers, index) {
  const grid = helpers.readGrid(helpers.args[index], helpers.getCell, helpers.ctx);
  if (!grid) fail("#VALUE!");
  if (grid.error) fail(grid.error);
  return grid.rows.flat().map((value) => (value === null || value === undefined || value === "" ? null : value));
}

function sameLength(a, b) {
  if (a.length !== b.length) fail("#N/A");
}

function aggregateValues(values, mode) {
  if (mode === 2 || mode === 3) return values.length;
  if (mode === 4) return Math.max(...values);
  if (mode === 6) return Math.min(...values);
  if (mode === 7) return values.reduce((s, v) => s + v, 0);
  if (mode === 5) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return values.reduce((s, v) => s + v, 0) / values.length;
}

function readSeries(helpers, valuesIndex, timelineIndex, aggregation) {
  const rawValues = column(helpers, valuesIndex);
  const rawTimeline = column(helpers, timelineIndex);
  sameLength(rawValues, rawTimeline);
  if (rawValues.length < 2) fail("#NUM!");
  const points = [];
  for (let i = 0; i < rawValues.length; i += 1) {
    if (rawTimeline[i] === null) continue;
    const t = toSerial(rawTimeline[i]);
    const v = rawValues[i] === null ? null : toNumber(rawValues[i]);
    points.push([t, v]);
  }
  if (points.length < 2) fail("#NUM!");
  points.sort((a, b) => a[0] - b[0]);
  const grouped = [];
  for (const [t, v] of points) {
    const last = grouped[grouped.length - 1];
    if (last && last.t === t) last.values.push(v);
    else grouped.push({ t, values: v === null ? [] : [v] });
  }
  const series = [];
  for (const g of grouped) {
    if (!g.values.length) continue;
    series.push([g.t, aggregateValues(g.values, aggregation)]);
  }
  if (series.length < 2) fail("#NUM!");
  return series;
}

function fillSeries(series, dataCompletion) {
  if (series.length < 2) return series;
  const gaps = [];
  for (let i = 1; i < series.length; i += 1) gaps.push(series[i][0] - series[i - 1][0]);
  const step = Math.min(...gaps.filter((g) => g > 0));
  if (!Number.isFinite(step) || step <= 0) fail("#NUM!");
  const out = [];
  for (let i = 0; i < series.length; i += 1) {
    out.push(series[i]);
    if (i === series.length - 1) break;
    const next = series[i + 1];
    const missing = Math.round((next[0] - series[i][0]) / step) - 1;
    for (let k = 1; k <= missing; k += 1) {
      const t = series[i][0] + k * step;
      if (!dataCompletion) out.push([t, 0]);
      else out.push([t, series[i][1] + ((next[1] - series[i][1]) * k) / (missing + 1)]);
    }
  }
  return out;
}

function autocorrelation(values, lag) {
  const n = values.length;
  if (lag <= 0 || lag >= n) return -1;
  const mean = values.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const d = values[i] - mean;
    den += d * d;
    if (i >= lag) num += d * (values[i - lag] - mean);
  }
  return den ? num / den : -1;
}

function detectSeasonality(values) {
  const n = values.length;
  if (n < 4) return 1;
  const maxLag = Math.min(24, Math.floor(n / 2));
  let best = 1;
  let bestScore = 0.3;
  for (let lag = 2; lag <= maxLag; lag += 1) {
    const score = autocorrelation(values, lag);
    if (score > bestScore) {
      best = lag;
      bestScore = score;
    }
  }
  return best;
}

function resolveSeasonality(value, values) {
  const raw = value === undefined || value === "" ? 1 : Math.trunc(toNumber(value));
  if (raw < 0 || raw > 8760) fail("#NUM!");
  if (raw === 0) return 1;
  if (raw === 1) return detectSeasonality(values);
  if (raw >= values.length) fail("#NUM!");
  return raw;
}

function initialModel(values, m) {
  const n = values.length;
  if (m <= 1) {
    const level = values[0];
    const trend = n > 1 ? (values[n - 1] - values[0]) / (n - 1) : 0;
    return { level, trend, season: [0] };
  }
  const first = values.slice(0, m);
  const level = first.reduce((s, v) => s + v, 0) / m;
  let trend = 0;
  if (n >= 2 * m) {
    const second = values.slice(m, 2 * m);
    const avg2 = second.reduce((s, v) => s + v, 0) / m;
    trend = (avg2 - level) / m;
  } else if (n > 1) {
    trend = (values[n - 1] - values[0]) / (n - 1);
  }
  const season = first.map((v) => v - level);
  const meanSeason = season.reduce((s, v) => s + v, 0) / m;
  return { level, trend, season: season.map((v) => v - meanSeason) };
}

function runModel(values, alpha, beta, gamma, m) {
  const init = initialModel(values, m);
  let level = init.level;
  let trend = init.trend;
  const season = [...init.season];
  const fitted = [];
  let sse = 0;
  for (let i = 0; i < values.length; i += 1) {
    if (i < m) {
      fitted.push(values[i]);
      continue;
    }
    const s = season[i % m];
    const forecast = level + trend + s;
    const error = values[i] - forecast;
    fitted.push(forecast);
    sse += error * error;
    const newLevel = alpha * (values[i] - s) + (1 - alpha) * (level + trend);
    const newTrend = beta * (newLevel - level) + (1 - beta) * trend;
    season[i % m] = gamma * (values[i] - newLevel) + (1 - gamma) * s;
    level = newLevel;
    trend = newTrend;
  }
  return { level, trend, season, fitted, sse };
}

function fit(values, m) {
  let best = null;
  const steps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  for (const alpha of steps) {
    for (const beta of steps) {
      const gammas = m > 1 ? steps : [0];
      for (const gamma of gammas) {
        const model = runModel(values, alpha, beta, gamma, m);
        if (!best || model.sse < best.sse) best = { ...model, alpha, beta, gamma, m };
      }
    }
  }
  return best;
}

function prepare(helpers, valuesIndex, timelineIndex, seasonalityIndex, completionIndex, aggregationIndex) {
  const aggregation = aggregationIndex === undefined || helpers.args[aggregationIndex] === undefined
    ? 1
    : Math.trunc(toNumber(helpers.ev(aggregationIndex)));
  if (aggregation < 1 || aggregation > 7) fail("#NUM!");
  const completion = completionIndex === undefined || helpers.args[completionIndex] === undefined
    ? 1
    : Math.trunc(toNumber(helpers.ev(completionIndex)));
  if (completion !== 0 && completion !== 1) fail("#NUM!");
  let series = readSeries(helpers, valuesIndex, timelineIndex, aggregation);
  series = fillSeries(series, completion);
  const values = series.map((p) => p[1]);
  const m = resolveSeasonality(
    seasonalityIndex === undefined || helpers.args[seasonalityIndex] === undefined ? undefined : helpers.ev(seasonalityIndex),
    values,
  );
  if (values.length < 2) fail("#NUM!");
  const model = fit(values, m);
  return { series, values, m, model };
}

function forecastAt(prepared, target, confidence) {
  const lastT = prepared.series[prepared.series.length - 1][0];
  const firstT = prepared.series[0][0];
  const step = prepared.series.length > 1 ? prepared.series[1][0] - firstT : 1;
  const h = (target - lastT) / step;
  if (!(h >= 0)) fail("#NUM!");
  const { level, trend, season, m, fitted } = prepared.model;
  const forecast = level + h * trend + (m > 1 ? season[(prepared.values.length - 1 + Math.max(1, Math.ceil(h))) % m] : 0);
  const n = prepared.values.length;
  let sse = 0;
  for (let i = m; i < n; i += 1) sse += (prepared.values[i] - fitted[i]) ** 2;
  const rmse = Math.sqrt(sse / Math.max(1, n - m));
  const z = confidence === 0.95 ? 1.959963984540054 : normalQuantile(confidence);
  const half = z * rmse * Math.sqrt(1 + Math.max(0, h));
  return { forecast, half };
}

function normalQuantile(p) {
  if (!(p > 0 && p < 1)) fail("#NUM!");
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  let q;
  let r;
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = p - 0.5;
  r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function evalForecast(helpers) {
  const target = toSerial(helpers.ev(0));
  const prepared = prepare(helpers, 1, 2, 3, 4, 5);
  return forecastAt(prepared, target, 0.95).forecast;
}

function evalConfint(helpers) {
  const target = toSerial(helpers.ev(0));
  const confidence = helpers.args[3] === undefined || helpers.args[3] === "" ? 0.95 : toNumber(helpers.ev(3));
  if (!(confidence > 0 && confidence < 1)) fail("#NUM!");
  const prepared = prepare(helpers, 1, 2, 4, 5, 6);
  return forecastAt(prepared, target, confidence).half;
}

function evalSeasonality(helpers) {
  const prepared = prepare(helpers, 0, 1, undefined, 2, 3);
  return prepared.m;
}

function evalStat(helpers) {
  const stat = Math.trunc(toNumber(helpers.ev(2)));
  if (stat < 1 || stat > 7) fail("#NUM!");
  const prepared = prepare(helpers, 0, 1, 3, 4, 5);
  const { model, values, m } = prepared;
  if (stat === 1) return model.alpha;
  if (stat === 2) return model.beta;
  if (stat === 3) return model.gamma;
  const errors = [];
  for (let i = m; i < values.length; i += 1) errors.push(values[i] - model.fitted[i]);
  if (!errors.length) fail("#NUM!");
  if (stat === 6) return errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length;
  if (stat === 7) return Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length);
  if (stat === 5) {
    let total = 0;
    for (let i = 0; i < errors.length; i += 1) {
      const y = values[i + m];
      const f = model.fitted[i + m];
      const denom = Math.abs(y) + Math.abs(f);
      total += denom ? (2 * Math.abs(errors[i])) / denom : 0;
    }
    return total / errors.length;
  }
  let naive = 0;
  let count = 0;
  for (let i = m; i < values.length; i += 1) {
    naive += Math.abs(values[i] - values[i - m]);
    count += 1;
  }
  if (!count || naive === 0) fail("#NUM!");
  return (errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length) / (naive / count);
}

const def = (name, description, minArgs, maxArgs, evaluate) => ({
  name, category: "Statistical", description, minArgs, maxArgs,
  evalNode: (node, helpers) => evaluate(helpers),
});

export const ADVANCED_FORMULA_FUNCTIONS_14 = {
  "FORECAST.ETS": def("FORECAST.ETS", "Returns an ETS forecast for a target date (Holt-Winters AAA approximation).", 3, 6, evalForecast),
  "FORECAST.ETS.CONFINT": def("FORECAST.ETS.CONFINT", "Returns a confidence interval half-width for an ETS forecast (approximation).", 3, 7, evalConfint),
  "FORECAST.ETS.SEASONALITY": def("FORECAST.ETS.SEASONALITY", "Returns the detected seasonal pattern length for a timeline.", 2, 4, evalSeasonality),
  "FORECAST.ETS.STAT": def("FORECAST.ETS.STAT", "Returns an ETS model statistic (alpha, beta, gamma, MASE, SMAPE, MAE or RMSE).", 3, 6, evalStat),
};

export default ADVANCED_FORMULA_FUNCTIONS_14;
