"use client";

import Link from "next/link";
import { Fragment, memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import {
  applySize,
  computeProcess,
  inputsFor,
  kpisUsing,
  computeSuite,
  DEFAULTS,
  FAMILIES,
  familyColor,
  formatKpi,
  formatVar,
  inr,
  kpiByRole,
  num,
  pct,
  PROCESSES_ROI,
  setVolume,
  SHARED_VARS,
  SIZE_PRESETS,
  SOURCE_LABELS,
  varById,
  working,
  yearCurve,
  type KpiResult,
  type KpiVar,
  type ProcessResult,
  type Source,
  type SuiteResult,
  type SuiteValues,
  type YearPoint,
} from "../../data/suite-roi";

const KEY = "vts.roi.kpi.v2";
const DIRECT_COLOR = "#2a78d6";
const UNLOCKED_COLOR = "#1baf7a";

interface Saved {
  values: SuiteValues;
  enabled: Record<string, boolean>;
  size?: string;
}

const roiText = (roi: number | null) => (roi == null ? "—" : pct(roi, 0));

/** Eases a number to its new value, so every change to the calculator lands with a visible jump. */
function useCountUp(target: number, duration = 700): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = origin + (target - origin) * eased;
      setShown(value);
      from.current = value;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

function Counter({ value, format = inr }: { value: number; format?: (value: number) => string }) {
  return <>{format(useCountUp(Number.isFinite(value) ? value : 0))}</>;
}

/** Travel Suite ROI: every process's value and return come from its KPI book, and the suite adds them up. */
export function SuiteRoiPage() {
  const [values, setValues] = useState<SuiteValues>(DEFAULTS);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [size, setSize] = useState<string>("established");
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState<string>(PROCESSES_ROI[0].id);
  // Charts, the hero and the scorecard follow a deferred copy, so a slider drag repaints only the
  // open process panel at once and the suite views catch up when the browser is free.
  const deferredValues = useDeferredValue(values);
  const deferredEnabled = useDeferredValue(enabled);
  const r = useMemo(() => computeSuite(deferredValues, deferredEnabled), [deferredValues, deferredEnabled]);
  const curve = useMemo(() => yearCurve(r), [r]);
  const activeProcess = PROCESSES_ROI.find((process) => process.id === active) ?? PROCESSES_ROI[0];
  const live = useMemo(() => computeProcess(activeProcess, values, enabled[activeProcess.id] !== false), [activeProcess, values, enabled]);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Saved | null;
      if (saved) {
        const clean: SuiteValues = { ...DEFAULTS };
        for (const key of Object.keys(DEFAULTS)) if (Number.isFinite(saved.values?.[key])) clean[key] = saved.values[key];
        setValues(clean);
        setEnabled(saved.enabled ?? {});
        if (saved.size) setSize(saved.size);
      }
    } catch {
      // Defaults apply.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ values, enabled, size }));
      } catch {
        // Edits last for this visit only.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [values, enabled, size, loaded]);

  const setValue = useCallback((id: string, value: number) => {
    setValues((current) => ({ ...current, [id]: value }));
    setSize("custom");
  }, []);
  const resetProcess = useCallback((processId: string) => {
    setValues((current) => {
      const next = { ...current };
      for (const key of Object.keys(DEFAULTS)) if (key.startsWith(`${processId}.`)) next[key] = DEFAULTS[key];
      return next;
    });
  }, []);
  const toggle = useCallback((id: string) => setEnabled((current) => ({ ...current, [id]: current[id] === false })), []);
  const pickSize = (id: string, factor: number) => {
    setSize(id);
    setValues((current) => applySize(current, factor));
  };
  const open = useCallback((id: string) => {
    setActive(id);
    document.getElementById("roi-calculator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const on = r.processes.filter((item) => item.enabled);
  const year = curve[curve.length - 1];

  return (
    <main className="page roi-page rx-page">
      <section className="rx-hero" aria-label="What the suite creates">
        <div className="rx-hero-glow" aria-hidden="true" />
        <div className="rx-hero-top">
          <p className="rx-kicker">Travel Suite · ROI from the process KPIs</p>
          <div className="rx-hero-tools">
            <button type="button" className="rx-ghost" onClick={() => downloadCsv(r, values)}>
              Export to Excel
            </button>
            <button
              type="button"
              className="rx-ghost"
              onClick={() => {
                setValues({ ...DEFAULTS });
                setEnabled({});
                setSize("established");
              }}
            >
              Reset
            </button>
          </div>
        </div>

        <div className="rx-hero-main">
          <div>
            <h1>
              Your AI agents create
              <span className="rx-big">
                <Counter value={r.net * 12} />
              </span>
              <span className="rx-big-sub">more every year, after the AI investment.</span>
            </h1>
            <div className="rx-badges">
              <span className="rx-badge hot">
                <b>
                  <Counter value={r.roi ?? 0} format={(value) => pct(value, 0)} />
                </b>
                suite ROI
              </span>
              <span className="rx-badge">
                <b>
                  <Counter value={r.net} />
                </b>
                net every month
              </span>
              <span className="rx-badge">
                <b>{Math.max(Math.round(r.paybackDays), 1)} days</b>
                to earn back the monthly investment
              </span>
            </div>
          </div>

          <div className="rx-sizer">
            <p className="rx-sizer-title">Size your business</p>
            <div className="rx-sizes" role="radiogroup" aria-label="Business size">
              {SIZE_PRESETS.map((preset) => (
                <button key={preset.id} type="button" role="radio" aria-checked={size === preset.id} onClick={() => pickSize(preset.id, preset.factor)}>
                  <strong>{preset.label}</strong>
                  <small>{preset.detail}</small>
                </button>
              ))}
            </div>
            <p className="rx-sizer-title">Pick your processes</p>
            <div className="rx-chips">
              {r.processes.map((item) => (
                <button
                  key={item.process.id}
                  type="button"
                  aria-pressed={item.enabled}
                  className="rx-chip"
                  style={{ "--c": familyColor(item.process.family) } as CSSProperties}
                  onClick={() => toggle(item.process.id)}
                >
                  <i aria-hidden="true" />
                  {item.process.short}
                </button>
              ))}
            </div>
            {size === "custom" ? <p className="rx-sizer-note">Using your own KPI variables from the calculator below.</p> : null}
          </div>
        </div>

        <dl className="rx-stats">
          <div>
            <dt>Total value created · Σ P-07</dt>
            <dd>
              <Counter value={r.value} />
            </dd>
            <small>per month, {on.length} processes</small>
          </div>
          <div>
            <dt>Direct value</dt>
            <dd>
              <Counter value={r.direct} />
            </dd>
            <small>effort and cost the agents take off</small>
          </div>
          <div>
            <dt>Unlocked value</dt>
            <dd>
              <Counter value={r.unlocked} />
            </dd>
            <small>revenue, leakage, incidents × confidence</small>
          </div>
          <div>
            <dt>AI investment · Σ C4</dt>
            <dd>
              <Counter value={r.investment} />
            </dd>
            <small>per month</small>
          </div>
        </dl>
      </section>

      <section className="card rx-card">
        <header className="rx-card-head">
          <div>
            <p className="rx-overline">Your first year</p>
            <h2>
              {inr(year?.earned ?? 0)} created against {inr(year?.paid ?? 0)} invested
            </h2>
            <p>Value builds as the agents go live in the first three months, then the gap keeps widening every month.</p>
          </div>
          <span className="rx-multiple">{roiText(year && year.paid ? (year.earned - year.paid) / year.paid : null)}</span>
        </header>
        <YearChart points={curve} />
      </section>

      <div className="rx-grid">
        <section className="card rx-card">
          <header className="rx-card-head">
            <div>
              <p className="rx-overline">Where the value comes from</p>
              <h2>{inr(r.value)} a month</h2>
            </div>
          </header>
          <Donut r={r} onPick={open} />
        </section>

        <section className="card rx-card">
          <header className="rx-card-head">
            <div>
              <p className="rx-overline">Direct and unlocked, by process</p>
              <h2>How P-07 splits</h2>
            </div>
          </header>
          <SplitBars r={r} onPick={open} />
        </section>
      </div>

      <section className="card rx-card">
        <header className="rx-card-head">
          <div>
            <p className="rx-overline">Process scorecard</p>
            <h2>Every process, read off its own KPIs</h2>
            <p>Target achievement, unit cost, value created (P-07), and ROI (P-08) for each process. The suite row adds P-07 and C4 across the plan.</p>
          </div>
        </header>
        <Scorecard r={r} onPick={open} />
      </section>

      <section className="rx-calc" id="roi-calculator" aria-label="Calculator by process">
        <header className="rx-calc-head">
          <div>
            <p className="rx-overline">Calculator</p>
            <h2>Put in your KPI variables, see every KPI move</h2>
            <p>Pick a process, drag its volume, or edit any variable. Each KPI shows its formula and the numbers going into it.</p>
          </div>
        </header>
        <div className="rx-tabs kx-tabs" role="tablist" aria-label="Processes">
          {r.processes.map((item) => (
            <button
              key={item.process.id}
              type="button"
              role="tab"
              aria-selected={active === item.process.id}
              className={item.enabled ? undefined : "off"}
              style={{ "--c": familyColor(item.process.family) } as CSSProperties}
              onClick={() => setActive(item.process.id)}
            >
              <i aria-hidden="true" />
              <span>
                {item.process.short}
                <small>{item.enabled ? inr(item.value) : "Not in the plan"}</small>
              </span>
            </button>
          ))}
        </div>
        <ProcessPanel
          key={live.process.id}
          item={live}
          values={values}
          setValue={setValue}
          setVolume={(next) => {
            setValues((state) => setVolume(state, live.process, next));
            setSize("custom");
          }}
          toggle={() => toggle(live.process.id)}
          resetProcess={() => resetProcess(live.process.id)}
        />
      </section>

      <details className="card roi-panel rc-finetune">
        <summary>
          <span>
            <strong>Suite-wide variables</strong>
            <small>C5 human cost per task and G9 confidence, used by every process formula</small>
          </span>
        </summary>
        <div className="rc-finetune-body">
          {SHARED_VARS.map((variable) => {
            const id = `shared.${variable.key}`;
            return <VarRow key={id} id={id} variable={variable} value={values[id]} onChange={(value) => setValue(id, value)} />;
          })}
        </div>
      </details>
    </main>
  );
}

/* ───────── charts ───────── */

const W = 760;
const H = 280;
const PAD = { top: 20, right: 120, bottom: 34, left: 64 };

/** Rounds a tick interval up to 1, 2, 2.5, or 5 times a power of ten. */
function niceStep(rough: number): number {
  const power = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1))));
  const scaled = rough / power;
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10;
  return nice * power;
}

const YearChart = memo(function YearChart({ points }: { points: YearPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const raw = Math.max(...points.map((point) => Math.max(point.earned, point.paid)), 1);
  const step = niceStep(raw / 4);
  const max = Math.ceil(raw / step) * step;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (month: number) => PAD.left + ((month - 1) / 11) * innerW;
  const y = (value: number) => PAD.top + innerH - (Math.max(value, 0) / max) * innerH;
  const earnedPath = points.map((point, index) => `${index ? "L" : "M"}${x(point.month)},${y(point.earned)}`).join(" ");
  const area = `${earnedPath} L${x(12)},${y(0)} L${x(1)},${y(0)} Z`;
  const paidPath = points.map((point, index) => `${index ? "L" : "M"}${x(point.month)},${y(point.paid)}`).join(" ");
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step);
  const last = points[points.length - 1];
  const point = hover !== null ? points[hover] : null;

  return (
    <div className="rx-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`First year: ${inr(last.earned)} created, ${inr(last.paid)} invested`} onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="rxArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2c70f6" stopOpacity="0.45" />
            <stop offset="1" stopColor="#00ccc5" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="rxLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2c70f6" />
            <stop offset="1" stopColor="#00ccc5" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} className="rx-grid-line" />
            <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end" className="rx-axis">
              {inr(tick)}
            </text>
          </g>
        ))}
        {points.map((item) => (
          <text key={item.month} x={x(item.month)} y={H - 10} textAnchor="middle" className="rx-axis">
            M{item.month}
          </text>
        ))}
        <path d={area} fill="url(#rxArea)" className="rx-area" />
        <path d={earnedPath} fill="none" stroke="url(#rxLine)" strokeWidth="3" strokeLinejoin="round" className="rx-line" pathLength={1} />
        <path d={paidPath} fill="none" stroke="#9aa9b1" strokeWidth="2" strokeDasharray="5 5" />
        <circle cx={x(12)} cy={y(last.earned)} r="5" fill="#00ccc5" stroke="#fff" strokeWidth="2" />
        <circle cx={x(12)} cy={y(last.paid)} r="4" fill="#9aa9b1" stroke="#fff" strokeWidth="2" />
        <text x={x(12) + 12} y={y(last.earned) + 4} className="rx-end-label strong">
          Created {inr(last.earned)}
        </text>
        <text x={x(12) + 12} y={y(last.paid) + 4} className="rx-end-label">
          C4 {inr(last.paid)}
        </text>
        {point ? (
          <g>
            <line x1={x(point.month)} x2={x(point.month)} y1={PAD.top} y2={PAD.top + innerH} className="rx-cross" />
            <circle cx={x(point.month)} cy={y(point.earned)} r="5" fill="#2c70f6" stroke="#fff" strokeWidth="2" />
            <circle cx={x(point.month)} cy={y(point.paid)} r="4" fill="#9aa9b1" stroke="#fff" strokeWidth="2" />
          </g>
        ) : null}
        {points.map((item, index) => (
          <rect key={item.month} x={x(item.month) - innerW / 22} y={PAD.top} width={innerW / 11} height={innerH} fill="transparent" onMouseEnter={() => setHover(index)} />
        ))}
      </svg>
      {point ? (
        <div className="rx-tip" style={{ left: `${(x(point.month) / W) * 100}%` }}>
          <strong>Month {point.month}</strong>
          <span>
            <i className="earned" /> Value created {inr(point.earned)}
          </span>
          <span>
            <i className="paid" /> AI investment {inr(point.paid)}
          </span>
          <b>Ahead by {inr(point.earned - point.paid)}</b>
        </div>
      ) : null}
      <div className="rx-legend">
        <span>
          <i className="earned" /> Value created (Σ P-07), cumulative
        </span>
        <span>
          <i className="paid" /> AI investment (Σ C4), cumulative
        </span>
      </div>
    </div>
  );
});

const Donut = memo(function Donut({ r, onPick }: { r: SuiteResult; onPick: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const slices = FAMILIES.map((family) => {
    const members = r.processes.filter((item) => item.enabled && item.process.family === family.id);
    return { id: family.id, name: family.name, value: members.reduce((sum, item) => sum + Math.max(item.value, 0), 0), color: family.color, first: members[0]?.process.id, count: members.length };
  }).filter((slice) => slice.value > 0);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const focus = slices.find((slice) => slice.id === hover);

  if (slices.length === 0) return <p className="rx-empty">Turn on a process to see where its value comes from.</p>;
  return (
    <div className="rx-donut">
      <svg viewBox="0 0 220 220" role="img" aria-label="Monthly value created by process family">
        <g transform="rotate(-90 110 110)">
          {slices.map((slice) => {
            const length = (slice.value / total) * circumference;
            const gap = slices.length > 1 ? 3 : 0;
            const element = (
              <circle
                key={slice.id}
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={hover === slice.id ? 30 : 24}
                strokeDasharray={`${Math.max(length - gap, 0.5)} ${circumference}`}
                strokeDashoffset={-offset}
                className="rx-slice"
                onMouseEnter={() => setHover(slice.id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => slice.first && onPick(slice.first)}
              />
            );
            offset += length;
            return element;
          })}
        </g>
        <text x="110" y="104" textAnchor="middle" className="rx-donut-label">
          {focus ? focus.name : "Every month"}
        </text>
        <text x="110" y="128" textAnchor="middle" className="rx-donut-value">
          {inr(focus ? focus.value : total)}
        </text>
      </svg>
      <ul className="rx-donut-legend">
        {slices.map((slice) => (
          <li key={slice.id} onMouseEnter={() => setHover(slice.id)} onMouseLeave={() => setHover(null)} className={hover === slice.id ? "on" : undefined}>
            <i style={{ background: slice.color }} />
            <span>
              {slice.name}
              {slice.count > 1 ? <em className="kx-count"> · {slice.count} processes</em> : null}
            </span>
            <b>{inr(slice.value)}</b>
            <small>{Math.round((slice.value / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
});

const SplitBars = memo(function SplitBars({ r, onPick }: { r: SuiteResult; onPick: (id: string) => void }) {
  const rows = r.processes.filter((item) => item.enabled);
  if (rows.length === 0) return <p className="rx-empty">Turn on a process to see its direct and unlocked value.</p>;
  const max = Math.max(...rows.map((item) => Math.max(item.direct, 0) + Math.max(item.unlocked, 0)), 1);
  return (
    <div className="kx-split">
      <ul>
        {rows.map((item) => (
          <li key={item.process.id}>
            <button type="button" className="rc-name" onClick={() => onPick(item.process.id)}>
              {item.process.short}
            </button>
            <span className="kx-split-track" title={`Direct ${inr(item.direct)} · Unlocked ${inr(item.unlocked)}`}>
              <i style={{ width: `${(Math.max(item.direct, 0) / max) * 100}%`, background: DIRECT_COLOR }} />
              <i style={{ width: `${(Math.max(item.unlocked, 0) / max) * 100}%`, background: UNLOCKED_COLOR }} />
            </span>
            <b>{inr(item.value)}</b>
          </li>
        ))}
      </ul>
      <div className="rx-legend">
        <span>
          <i style={{ background: DIRECT_COLOR }} /> Direct · {inr(r.direct)}
        </span>
        <span>
          <i style={{ background: UNLOCKED_COLOR }} /> Unlocked · {inr(r.unlocked)}
        </span>
      </div>
    </div>
  );
});

const Scorecard = memo(function Scorecard({ r, onPick }: { r: SuiteResult; onPick: (id: string) => void }) {
  return (
    <div className="table-wrap">
      <table className="rc-table kx-score">
        <thead>
          <tr>
            <th>Process</th>
            <th className="r">Target achievement</th>
            <th>Unit cost</th>
            <th className="r">Value created · P-07</th>
            <th className="r">AI investment · C4</th>
            <th className="r">ROI · P-08</th>
          </tr>
        </thead>
        <tbody>
          {r.processes.map((item) => {
            const target = kpiByRole(item, "target");
            const cost = kpiByRole(item, "cost");
            return (
              <tr key={item.process.id} className={item.enabled ? undefined : "off"}>
                <td>
                  <span className="kx-proc">
                    <i style={{ background: familyColor(item.process.family) }} aria-hidden="true" />
                    <button type="button" className="rc-name" onClick={() => onPick(item.process.id)}>
                      {item.process.short}
                    </button>
                  </span>
                </td>
                <td className="r">
                  {target ? formatKpi(target.value, target.def.format) : "—"}
                  <small className="kx-code">{target?.def.code}</small>
                </td>
                <td>
                  <b className="kx-num">{cost ? formatKpi(cost.value, cost.def.format) : "—"}</b>
                  <small className="kx-sub">
                    {cost?.def.code} {cost?.def.name.toLowerCase()}
                  </small>
                </td>
                <td className="r">{inr(item.value)}</td>
                <td className="r">{inr(item.investment)}</td>
                <td className={`r ${item.roi != null && item.roi < 0 ? "neg" : "rc-return"}`}>{roiText(item.roi)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>Suite · processes in the plan</td>
            <td />
            <td />
            <td className="r">{inr(r.value)}</td>
            <td className="r">{inr(r.investment)}</td>
            <td className="r rc-return">{roiText(r.roi)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
});

/* ───────── process calculator ───────── */

const SOURCE_ORDER: Source[] = ["client", "ai", "bench", "est", "vib"];
const WIDE_QUERY = "(min-width: 1200px)";

/** True when the configure rail fits beside the KPIs; below that it becomes a bottom sheet. */
function useWide(): boolean {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const media = window.matchMedia(WIDE_QUERY);
    const sync = () => setWide(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return wide;
}

/** Resolves a variable code for this process: its own variables first, then C5 and G9. */
function resolveVar(processId: string, key: string): { id: string; variable: KpiVar } | null {
  const own = varById(`${processId}.${key}`);
  if (own) return { id: `${processId}.${key}`, variable: own };
  const shared = varById(`shared.${key}`);
  return shared ? { id: `shared.${key}`, variable: shared } : null;
}

const kpiText = (kpi: KpiResult, value: number) => (kpi.def.role === "roi" ? roiText(value) : formatKpi(value, kpi.def.format));

type RailMode = "kpi" | "all";

function ProcessPanel({
  item,
  values,
  setValue,
  setVolume: onVolume,
  toggle,
  resetProcess,
}: {
  item: ProcessResult;
  values: SuiteValues;
  setValue: (id: string, value: number) => void;
  setVolume: (value: number) => void;
  toggle: () => void;
  resetProcess: () => void;
}) {
  const { process } = item;
  const color = familyColor(process.family);
  const volumeVar = process.variables.find((variable) => variable.key === process.volume.key) as KpiVar;
  const volumeId = `${process.id}.${process.volume.key}`;
  const pulse = item.kpis.filter((kpi) => kpi.def.group === "pulse");
  const signals = item.kpis.filter((kpi) => kpi.def.group === "signal");
  const p07 = item.kpis.find((kpi) => kpi.def.code === "P-07");
  const p08 = item.kpis.find((kpi) => kpi.def.code === "P-08");
  const wide = useWide();
  // The rail opens on P-07, the headline, so it never starts as a wall of every input.
  const [selected, setSelected] = useState<string>("P-07");
  const [mode, setMode] = useState<RailMode>("kpi");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const lit = useMemo(() => (hoverKey ? new Set(kpisUsing(process, hoverKey)) : null), [hoverKey, process]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (code: string) => {
    setSelected(code);
    setMode("kpi");
    setSheetOpen(true);
  };
  const tileProps = (kpi: KpiResult) => ({
    kpi,
    item,
    selected: mode === "kpi" && selected === kpi.def.code,
    lit: lit?.has(kpi.def.code) ?? false,
    onPick: () => pick(kpi.def.code),
  });

  const rail = (
    <ConfigRail
      item={item}
      values={values}
      setValue={setValue}
      selected={selected}
      mode={mode}
      setMode={setMode}
      onHover={setHoverKey}
      resetProcess={resetProcess}
      onClose={wide ? undefined : () => setSheetOpen(false)}
    />
  );

  return (
    <div className="card rx-panel" style={{ "--c": color } as CSSProperties}>
      <header className="rc-division-head">
        <div>
          <h3>{process.name}</h3>
          <p>{process.pitch}</p>
          <p className="sr-agents">
            Agents: {process.agents} ·{" "}
            <Link href={process.href} className="roi-link">
              Open the process
            </Link>
          </p>
        </div>
        <IncludeSwitch on={item.enabled} label={`Include ${process.name}`} onToggle={toggle} />
      </header>

      <div className="rx-panel-grid">
        <div className="rc-volumes">
          <VolumeSlider id={volumeId} variable={volumeVar} range={process.volume} value={values[volumeId]} onChange={onVolume} />
        </div>
        <div className="rx-result">
          <span>P-07 · Total value created</span>
          <strong>{inr(item.value)}</strong>
          <small>
            a month · P-08 ROI {roiText(item.roi)} on C4 {inr(item.investment)}
          </small>
        </div>
      </div>

      <div className="kx-layout">
        <div className="kx-main">
          <section aria-label="Pulse KPIs">
            <h4 className="kx-h">
              Pulse <span>Click a KPI to tune the inputs behind it</span>
            </h4>
            <div className="kx-grid">
              {pulse.map((kpi) => (
                <KpiTile key={kpi.def.code} {...tileProps(kpi)} />
              ))}
            </div>
          </section>

          <section aria-label="Signal KPIs">
            <h4 className="kx-h">Signals</h4>
            <div className="kx-grid">
              {signals.map((kpi) => (kpi.def.funnel ? <FunnelTile key={kpi.def.code} {...tileProps(kpi)} /> : <KpiTile key={kpi.def.code} {...tileProps(kpi)} />))}
            </div>
          </section>

          <details className="card roi-panel rc-driver kx-build">
            <summary>
              <span className="roi-dot growth" aria-hidden="true" />
              <span className="rc-driver-text">
                <strong>How P-07 and P-08 are built</strong>
                <small>{p07?.def.meaning}</small>
              </span>
              <b>{inr(item.value)}</b>
            </summary>
            <div className="table-wrap">
              <table className="roi-steps">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Formula</th>
                    <th>Working</th>
                    <th className="r">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: `Direct · ${process.direct.name}`, part: process.direct, value: item.direct },
                    { label: `Unlocked · ${process.unlocked.name}`, part: process.unlocked, value: item.unlocked },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td>
                        {row.label}
                        <small className="kx-sub">{row.part.meaning}</small>
                      </td>
                      <td className="work">
                        <code>{row.part.formula}</code>
                      </td>
                      <td className="work">{working(row.part.formula, process, item.get, item.done)}</td>
                      <td className={row.value < 0 ? "r neg" : "r"}>{inr(row.value)}</td>
                    </tr>
                  ))}
                  <tr className="total">
                    <td>P-07 · Total value created</td>
                    <td className="work">
                      <code>Direct + Unlocked</code>
                    </td>
                    <td className="work">
                      {inr(item.direct)} + {inr(item.unlocked)}
                    </td>
                    <td className="r">{inr(item.value)}</td>
                  </tr>
                  <tr className="total">
                    <td>P-08 · ROI</td>
                    <td className="work">
                      <code>{p08?.def.formula}</code>
                    </td>
                    <td className="work">{p08?.working}</td>
                    <td className="r">{roiText(item.roi)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </details>
        </div>

        {wide ? <aside className="kx-rail">{rail}</aside> : null}
      </div>

      {!wide && typeof document !== "undefined"
        ? createPortal(
            <>
              <button type="button" className={`kx-scrim${sheetOpen ? " open" : ""}`} aria-label="Close inputs" tabIndex={sheetOpen ? 0 : -1} onClick={() => setSheetOpen(false)} />
              <aside className={`kx-sheet${sheetOpen ? " open" : ""}`} style={{ "--c": color } as CSSProperties} aria-hidden={!sheetOpen} aria-label="Configure inputs">
                {rail}
              </aside>
              {!sheetOpen ? (
                <button type="button" className="kx-fab" onClick={() => setSheetOpen(true)}>
                  <SlidersIcon /> Configure {process.short}
                </button>
              ) : null}
            </>,
            document.body,
          )
        : null}
    </div>
  );
}

function SlidersIcon() {
  return (
    <svg className="kx-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  );
}

type SourceFilter = Source | "all" | "edited";

/**
 * The inspector beside the KPIs. "This KPI" lists only the inputs behind the picked KPI, with its
 * value and working on top. "All inputs" adds a search and a source filter so a long list stays
 * easy to scan. P-07 and P-08 sit in the footer and move as you drag.
 */
function ConfigRail({
  item,
  values,
  setValue,
  selected,
  mode,
  setMode,
  onHover,
  resetProcess,
  onClose,
}: {
  item: ProcessResult;
  values: SuiteValues;
  setValue: (id: string, value: number) => void;
  selected: string;
  mode: RailMode;
  setMode: (mode: RailMode) => void;
  onHover: (key: string | null) => void;
  resetProcess: () => void;
  onClose?: () => void;
}) {
  const { process } = item;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SourceFilter>("all");
  const kpi = item.kpis.find((entry) => entry.def.code === selected);
  const all = useMemo(() => [...process.variables.map((variable) => variable.key), ...SHARED_VARS.map((variable) => variable.key)], [process]);
  const resolved = useMemo(() => all.map((key) => resolveVar(process.id, key)).filter((entry): entry is { id: string; variable: KpiVar } => entry !== null), [all, process.id]);
  const isEdited = (entry: { id: string; variable: KpiVar }) => values[entry.id] !== entry.variable.value;
  const editedCount = resolved.filter((entry) => entry.id.startsWith(`${process.id}.`) && isEdited(entry)).length;
  const sources = SOURCE_ORDER.filter((source) => resolved.some((entry) => entry.variable.source === source));

  const shown = (() => {
    if (mode === "kpi") return inputsFor(process, selected).map((key) => resolveVar(process.id, key)).filter((entry): entry is { id: string; variable: KpiVar } => entry !== null);
    const needle = query.trim().toLowerCase();
    return resolved.filter((entry) => {
      if (filter === "edited" && !isEdited(entry)) return false;
      if (filter !== "all" && filter !== "edited" && entry.variable.source !== filter) return false;
      if (!needle) return true;
      return entry.variable.key.toLowerCase() === needle || entry.variable.label.toLowerCase().includes(needle) || entry.variable.meaning.toLowerCase().includes(needle);
    });
  })();

  const row = (entry: { id: string; variable: KpiVar }) => (
    <InputRow
      key={entry.id}
      id={entry.id}
      variable={entry.variable}
      value={values[entry.id]}
      onChange={(value) => setValue(entry.id, value)}
      onHover={(on) => onHover(on ? entry.variable.key : null)}
    />
  );

  return (
    <div className="kx-config">
      <header className="kx-config-head">
        <div className="kx-seg" role="tablist" aria-label="Inputs to show">
          <button type="button" role="tab" aria-selected={mode === "kpi"} onClick={() => setMode("kpi")}>
            {selected}
          </button>
          <button type="button" role="tab" aria-selected={mode === "all"} onClick={() => setMode("all")}>
            All inputs <span>{resolved.length}</span>
          </button>
        </div>
        {onClose ? (
          <button type="button" className="kx-close" aria-label="Close inputs" onClick={onClose}>
            ×
          </button>
        ) : null}
      </header>

      {mode === "kpi" && kpi ? (
        <div className="kx-live">
          <span className="kx-live-name">
            <span className="kx-code">{kpi.def.code}</span> {kpi.def.name}
          </span>
          <strong className={kpi.value < 0 ? "neg" : undefined}>{kpiText(kpi, kpi.value)}</strong>
          {kpi.def.funnel ? (
            <code>{kpi.def.formula}</code>
          ) : (
            <code>
              {kpi.def.formula}
              {kpi.working && kpi.working !== kpi.def.formula ? <em>= {kpi.working}</em> : null}
            </code>
          )}
        </div>
      ) : null}

      {mode === "all" ? (
        <div className="kx-filter">
          <input type="search" placeholder="Find an input, e.g. bookings or BL1" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Find an input" />
          <div className="kx-chips" role="group" aria-label="Filter by source">
            {(["all", ...sources, "edited"] as SourceFilter[]).map((option) => {
              const count =
                option === "all" ? resolved.length : option === "edited" ? resolved.filter(isEdited).length : resolved.filter((entry) => entry.variable.source === option).length;
              if (option === "edited" && count === 0) return null;
              return (
                <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>
                  {option === "all" ? "All" : option === "edited" ? "Changed" : SOURCE_LABELS[option]}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="kx-inputs">
        {shown.length === 0 ? <p className="kx-empty">No input matches “{query}”.</p> : null}
        {mode === "all" && filter === "all" && !query.trim()
          ? [...sources.map((source) => ({ title: SOURCE_LABELS[source], entries: shown.filter((entry) => entry.id.startsWith(`${process.id}.`) && entry.variable.source === source) })), { title: "Suite-wide", entries: shown.filter((entry) => entry.id.startsWith("shared.")) }]
              .filter((group) => group.entries.length)
              .map((group) => (
                <Fragment key={group.title}>
                  <h5 className="kx-group">{group.title}</h5>
                  {group.entries.map(row)}
                </Fragment>
              ))
          : shown.map(row)}
      </div>

      <footer className="kx-config-foot">
        <dl>
          <div>
            <dt>P-07</dt>
            <dd>{inr(item.value)}</dd>
          </div>
          <div>
            <dt>P-08 ROI</dt>
            <dd>{roiText(item.roi)}</dd>
          </div>
        </dl>
        {editedCount ? (
          <button type="button" className="roi-link" onClick={resetProcess}>
            Reset {editedCount} changed
          </button>
        ) : null}
      </footer>
    </div>
  );
}

function tileKeys(onPick: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPick();
  };
}

interface TileProps {
  kpi: KpiResult;
  item: ProcessResult;
  selected: boolean;
  lit: boolean;
  onPick: () => void;
}

/** A compact, even-height KPI card. The full working lives in the rail once the KPI is picked. */
function KpiTile({ kpi, item, selected, lit, onPick }: TileProps) {
  const { def, value } = kpi;
  const compare = def.compare ? varById(`${item.process.id}.${def.compare.key}`) : null;
  const base = def.compare ? item.get(def.compare.key) : null;
  const better = def.compare && base != null && Number.isFinite(value) ? (def.compare.better === "up" ? value >= base : value <= base) : null;
  const highlight = def.role === "value" || def.role === "roi";
  return (
    <article
      className={`kx-tile${highlight ? " hi" : ""}${selected ? " on" : ""}${lit ? " lit" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${def.code} ${def.name}, ${kpiText(kpi, value)}. Tune its inputs.`}
      title={kpi.working ? `${def.formula} = ${kpi.working}` : def.formula}
      onClick={onPick}
      onKeyDown={tileKeys(onPick)}
    >
      <header>
        <span className="kx-code">{def.code}</span>
        <span className="kx-name">{def.name}</span>
      </header>
      <strong className={value < 0 ? "neg" : undefined}>{kpiText(kpi, value)}</strong>
      {compare && base != null ? (
        <span className={`kx-compare ${better ? "good" : "bad"}`}>
          {better ? "▲" : "▼"} vs {def.compare?.key} {formatVar(compare, base)}
        </span>
      ) : (
        <small>{def.meaning}</small>
      )}
      <code>{def.formula}</code>
    </article>
  );
}

function FunnelTile({ kpi, item, selected, lit, onPick }: TileProps) {
  const funnel = kpi.def.funnel!;
  const counts = funnel.stages.map((key) => item.get(key));
  const top = Math.max(counts[0] || 0, 1);
  const bench = funnel.benchmark ? item.get(funnel.benchmark) : null;
  const gap = bench != null && Number.isFinite(kpi.value) ? (kpi.value - bench) * 100 : null;
  return (
    <article
      className={`kx-tile kx-funnel${selected ? " on" : ""}${lit ? " lit" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${kpi.def.code} ${kpi.def.name}, end to end ${pct(kpi.value)}. Tune its inputs.`}
      onClick={onPick}
      onKeyDown={tileKeys(onPick)}
    >
      <header>
        <span className="kx-code">{kpi.def.code}</span>
        <span className="kx-name">{kpi.def.name}</span>
        <span className="kx-funnel-end">
          End to end <b>{pct(kpi.value)}</b>
          {bench != null ? (
            <span className={`kx-compare ${gap != null && gap >= 0 ? "good" : "bad"}`}>
              {" "}
              {gap != null ? formatKpi(gap, "pp") : "—"} vs {funnel.benchmark}
            </span>
          ) : null}
        </span>
      </header>
      <ol>
        {funnel.stages.map((key, index) => (
          <li key={key}>
            <span>
              {funnel.labels[index]} <em>{key}</em>
            </span>
            <span className="kx-funnel-track">
              <i style={{ transform: `scaleX(${Math.min(counts[index] / top, 1)})` }} />
            </span>
            <b>{num(counts[index])}</b>
            <small>{index ? pct(counts[index] / Math.max(counts[index - 1], 1)) : ""}</small>
          </li>
        ))}
      </ol>
    </article>
  );
}

/* ───────── inputs ───────── */

function shownValue(variable: KpiVar, value: number): number {
  return variable.unit === "pct" ? Number((value * 100).toFixed(4)) : value;
}

function parseInput(variable: KpiVar, raw: string): number | null {
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return null;
  return variable.unit === "pct" ? parsed / 100 : parsed;
}

const SUFFIX: Partial<Record<KpiVar["unit"], string>> = { pct: "%", min: "min", hrs: "h", days: "days", sec: "s", pts: "pts" };

function VolumeSlider({
  id,
  variable,
  range,
  value,
  onChange,
}: {
  id: string;
  variable: KpiVar;
  range: { min: number; max: number; step: number };
  value: number;
  onChange: (value: number) => void;
}) {
  const max = Math.max(range.max, value);
  const fill = ((value - range.min) / Math.max(max - range.min, 1)) * 100;
  return (
    <div className="rc-volume">
      <div className="rc-volume-head">
        <label htmlFor={`rc-${id}`}>
          <span className="kx-code">{variable.key}</span> {variable.label} per month
        </label>
        <span className="roi-field rc-volume-field">
          <input
            id={`rc-${id}`}
            type="number"
            inputMode="numeric"
            value={value}
            min={1}
            step={range.step}
            onChange={(event) => {
              const parsed = parseInput(variable, event.target.value);
              if (parsed !== null && parsed > 0) onChange(parsed);
            }}
          />
        </span>
      </div>
      <input
        className="rc-range"
        type="range"
        min={range.min}
        max={max}
        step={range.step}
        value={value}
        aria-label={variable.label}
        style={{ "--fill": `${fill}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="rc-volume-foot">
        <small>{variable.meaning} The counts and sums that follow from it move with it.</small>
        <small>
          {num(range.min)} – {num(max)}
        </small>
      </div>
    </div>
  );
}

/** A drag range around the variable's default: 0–100% for shares, about 3× the default otherwise. */
function sliderRange(variable: KpiVar, value: number): { min: number; max: number; step: number } {
  if (variable.unit === "pct") {
    const max = variable.value >= 0.3 ? 1 : Math.min(1, Math.max(variable.value * 3, 0.05));
    return { min: 0, max: Math.max(max, value), step: 0.001 };
  }
  const max = Math.max(Math.abs(variable.value) * 3, Math.abs(value), 10);
  const min = variable.unit === "pts" ? -max : 0;
  if (variable.unit === "num" || variable.unit === "inr") return { min, max, step: Math.max(1, niceStep(max / 300)) };
  return { min, max, step: max <= 50 ? 0.1 : 1 };
}

/** One input: source dot, code, label, and the value on one line, with a thin slider underneath. */
function InputRow({
  id,
  variable,
  value,
  onChange,
  onHover,
}: {
  id: string;
  variable: KpiVar;
  value: number;
  onChange: (value: number) => void;
  onHover: (on: boolean) => void;
}) {
  const range = sliderRange(variable, value);
  const fill = ((value - range.min) / Math.max(range.max - range.min, 1e-9)) * 100;
  const edited = value !== variable.value;
  return (
    <div
      className={`kx-row${edited ? " edited" : ""}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
    >
      <div className="kx-row-top">
        <i className={`kx-src ${variable.source}`} title={`${SOURCE_LABELS[variable.source]} · ${variable.system}`} aria-hidden="true" />
        <label htmlFor={`kx-${id}`} title={`${variable.label}. ${variable.meaning} Source: ${variable.system}.`}>
          <span className="kx-code">{variable.key}</span>
          <span className="kx-label">{variable.label}</span>
        </label>
        {edited ? (
          <button type="button" className="kx-undo" title={`Reset to ${formatVar(variable, variable.value)}`} aria-label={`Reset ${variable.label} to ${formatVar(variable, variable.value)}`} onClick={() => onChange(variable.value)}>
            ↺
          </button>
        ) : null}
        <span className="roi-field kx-field">
          {variable.unit === "inr" ? <span>₹</span> : null}
          <input
            id={`kx-${id}`}
            type="number"
            inputMode="decimal"
            step={variable.unit === "pct" ? "0.1" : variable.unit === "inr" ? "100" : "1"}
            value={shownValue(variable, value)}
            onChange={(event) => {
              const parsed = parseInput(variable, event.target.value);
              if (parsed !== null) onChange(parsed);
            }}
          />
          {SUFFIX[variable.unit] ? <span>{SUFFIX[variable.unit]}</span> : null}
        </span>
      </div>
      <input
        className="kx-range"
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        aria-label={`${variable.key} ${variable.label}`}
        style={{ "--fill": `${Math.min(Math.max(fill, 0), 100)}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

function VarRow({ id, variable, value, onChange }: { id: string; variable: KpiVar; value: number; onChange: (value: number) => void }) {
  const edited = value !== variable.value;
  return (
    <div className={`roi-irow${variable.source === "est" ? " est" : ""}${edited ? " edited" : ""}`}>
      <div className="roi-ilabel">
        <label htmlFor={`rc-${id}`}>
          <span className="kx-code">{variable.key}</span> {variable.label}
        </label>
        <p>{variable.meaning}</p>
        <div className="roi-imeta">
          <span className={`roi-tag ${variable.source}`}>
            <i aria-hidden="true" />
            {SOURCE_LABELS[variable.source]}
          </span>
          <small className="kx-system">{variable.system}</small>
          {edited ? (
            <button type="button" className="roi-link" onClick={() => onChange(variable.value)}>
              Reset to {formatVar(variable, variable.value)}
            </button>
          ) : null}
        </div>
      </div>
      <span className="roi-field">
        {variable.unit === "inr" ? <span>₹</span> : null}
        <input
          id={`rc-${id}`}
          type="number"
          inputMode="decimal"
          step={variable.unit === "pct" ? "0.1" : variable.unit === "inr" ? "100" : "1"}
          value={shownValue(variable, value)}
          onChange={(event) => {
            const parsed = parseInput(variable, event.target.value);
            if (parsed !== null) onChange(parsed);
          }}
        />
        {SUFFIX[variable.unit] ? <span>{SUFFIX[variable.unit]}</span> : null}
      </span>
    </div>
  );
}

function IncludeSwitch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <label className="rc-include">
      <span>{on ? "In the plan" : "Not in the plan"}</span>
      <button type="button" role="switch" className="pl-switch" aria-checked={on} aria-label={label} onClick={onToggle}>
        <i aria-hidden="true" />
      </button>
    </label>
  );
}

/* ───────── export ───────── */

function downloadCsv(r: SuiteResult, values: SuiteValues) {
  const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const rows: (string | number)[][] = [
    ["Travel Suite ROI from the process KPIs"],
    [],
    ["Process", "In plan", "Direct (INR)", "Unlocked (INR)", "P-07 Total value created (INR)", "C4 AI investment (INR)", "P-08 ROI"],
    ...r.processes.map((item): (string | number)[] => [
      item.process.name,
      item.enabled ? "Yes" : "No",
      Math.round(item.direct),
      Math.round(item.unlocked),
      Math.round(item.value),
      Math.round(item.investment),
      item.roi == null ? "" : `${(item.roi * 100).toFixed(1)}%`,
    ]),
    ["Suite", "", Math.round(r.direct), Math.round(r.unlocked), Math.round(r.value), Math.round(r.investment), r.roi == null ? "" : `${(r.roi * 100).toFixed(1)}%`],
    [],
    ["Process", "Code", "Group", "KPI", "Formula", "Working", "Value"],
    ...r.processes.flatMap((item) =>
      item.kpis.map((kpi): (string | number)[] => [
        item.process.name,
        kpi.def.code,
        kpi.def.group === "pulse" ? "Pulse" : "Signals",
        kpi.def.name,
        kpi.def.formula,
        kpi.working,
        kpi.def.role === "roi" ? roiText(kpi.value) : formatKpi(kpi.value, kpi.def.format),
      ]),
    ),
    [],
    ["Process", "Variable", "Name", "Value", "Unit", "Source", "System"],
    ...Object.keys(DEFAULTS).map((id): (string | number)[] => {
      const variable = varById(id) as KpiVar;
      const [scope] = id.split(".");
      const name = scope === "shared" ? "Suite-wide" : PROCESSES_ROI.find((process) => process.id === scope)?.name ?? scope;
      return [name, variable.key, variable.label, values[id], variable.unit, SOURCE_LABELS[variable.source], variable.system];
    }),
  ];
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "travel-suite-roi-kpis.csv";
  link.click();
  URL.revokeObjectURL(url);
}
