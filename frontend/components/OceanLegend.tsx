"use client";

import type { CSSProperties } from "react";
import { VARIABLES, type Colourmap, type VariableKey } from "./OceanMap";
import { VARIABLE_RANGES } from "./oceanRanges";

/*
  Colour bar for the ocean map or globe, styled with Tailwind CSS. It takes the
  same form values as <OceanMap> (variable, colourmap, reverse, range), so you
  can pass the same state to both:

      <OceanMap    variable={variable} colourmap={colourmap} reverse={reverse} rangeMin={min} rangeMax={max} ... />
      <OceanLegend variable={variable} colourmap={colourmap} reverse={reverse} rangeMin={min} rangeMax={max} depth={depth} date={date} />

  Place it with className, for example:
      className="pointer-events-none absolute bottom-6 left-3 z-[1100]"

  The colours below are the well-known key colours of each colour set, so the
  bar is close to the map but not guaranteed to match it exactly. If yours
  differ, pass your own list with the `colours` prop.
*/

// Only the sets listed here have built-in colours. Any other colour set
// (for example one you added to OceanMap) uses the `colours` prop, or falls
// back to "thermal" with a note.
export const COLOUR_STOPS: Partial<Record<Colourmap, string[]>> = {
  thermal: ["#042333", "#2c3395", "#744992", "#b15f82", "#eb7958", "#fbb43d", "#e8fa5b"],
  plasma: ["#0d0887", "#46039f", "#7201a8", "#9c179e", "#bd3786", "#d8576b", "#ed7953", "#fb9f3a", "#fdca26", "#f0f921"],
  inferno: ["#000004", "#1b0c41", "#4a0c6b", "#781c6d", "#a52c60", "#cf4446", "#ed6925", "#fb9b06", "#f7d13d", "#fcffa4"],
  viridis: ["#440154", "#482878", "#3e4989", "#31688e", "#26828e", "#1f9e89", "#35b779", "#6ece58", "#b5de2b", "#fde725"],
  magma: ["#000004", "#180f3e", "#451077", "#721f81", "#9f2f7f", "#cd4071", "#f1605d", "#fd9567", "#feca8d", "#fcfdbf"],
  jet: ["#00007f", "#0000ff", "#007fff", "#00ffff", "#7fff7f", "#ffff00", "#ff7f00", "#ff0000", "#7f0000"],
};

// Variables missing from these lists still work: no unit is shown, and the
// legend shows "low" and "high" unless a range is typed in the form.
const UNITS: Partial<Record<VariableKey, string>> = {
  thetao: "°C",
  so: "psu",
  uo: "m/s",
  vo: "m/s",
  wo: "m/s",
  zos: "m",
  mlotst: "m",
  tob: "°C",
  sob: "psu",
};

// Where the value is measured, for variables that have no depth choice
const WHERE: Partial<Record<VariableKey, string>> = {
  zos: "Sea surface",
  tob: "Sea floor",
  sob: "Sea floor",
};

// Full class names are written out so Tailwind can find them when it scans the file
const TONE = {
  light: {
    panel: "bg-white/90 border-black/15 text-slate-900",
    muted: "text-slate-500",
    bar: "border-black/20",
    tick: "bg-slate-500",
  },
  dark: {
    panel: "bg-slate-900/80 border-white/15 text-slate-100",
    muted: "text-slate-400",
    bar: "border-white/25",
    tick: "bg-slate-400",
  },
} as const;

type NumberLike = number | string | undefined | null;

function toNumber(v: NumberLike): number {
  if (v === undefined || v === null || v === "") return NaN;
  return Number(v);
}

// Fewest decimals that still shows every tick value correctly
function formatTicks(values: number[]): string[] {
  const step = Math.abs(values[1] - values[0]) || 1;
  for (let digits = 0; digits <= 6; digits++) {
    if (values.every((v) => Math.abs(Number(v.toFixed(digits)) - v) < step * 0.01)) {
      return values.map((v) => (Number(v.toFixed(digits)) === 0 ? (0).toFixed(digits) : v.toFixed(digits)));
    }
  }
  return values.map((v) => v.toPrecision(3));
}

// The default range for each variable lives in oceanRanges.ts (shared with the form)
export { VARIABLE_RANGES };

export interface ResolvedRange {
  min: number | undefined;
  max: number | undefined;
  /**
   * form: both limits typed. partial: one typed, the other taken from the
   * default. default: nothing typed, variable default used. invalid: typed
   * limits unusable (minimum not below maximum). none: nothing to show.
   */
  source: "form" | "partial" | "default" | "invalid" | "none";
  message?: string;
}

/**
 * Works out the range for a variable from what the form holds. Give the result
 * to BOTH <OceanMap rangeMin rangeMax> and <OceanLegend>, so the colours on
 * the map and the numbers on the legend always agree.
 *
 *   const r = resolveRange(variable, form.rangeMin, form.rangeMax);
 *   <OceanMap rangeMin={r.min} rangeMax={r.max} ... />
 *   <OceanLegend rangeMin={r.min} rangeMax={r.max} ... />
 */
export function resolveRange(
  variable: VariableKey,
  rangeMin?: NumberLike,
  rangeMax?: NumberLike,
  useDefault = true,
): ResolvedRange {
  const def = VARIABLE_RANGES[variable];
  const lo = toNumber(rangeMin);
  const hi = toNumber(rangeMax);
  const hasLo = Number.isFinite(lo);
  const hasHi = Number.isFinite(hi);

  const fallback = (source: "default" | "invalid", message?: string): ResolvedRange =>
    useDefault && def
      ? { min: def.min, max: def.max, source, message }
      : { min: undefined, max: undefined, source: source === "default" ? "none" : source, message };
  const wrongWay = "The minimum must be below the maximum.";

  if (hasLo && hasHi) return lo < hi ? { min: lo, max: hi, source: "form" } : fallback("invalid", wrongWay);

  if (hasLo || hasHi) {
    if (!def) return { min: undefined, max: undefined, source: "invalid", message: "Enter both a minimum and a maximum." };
    const min = hasLo ? lo : def.min;
    const max = hasHi ? hi : def.max;
    return min < max ? { min, max, source: "partial" } : fallback("invalid", wrongWay);
  }
  return fallback("default");
}

export interface OceanLegendProps {
  variable: VariableKey;
  colourmap?: Colourmap;
  reverse?: boolean;
  /** Range typed in the form. Empty boxes use the default range for the variable. */
  rangeMin?: NumberLike;
  rangeMax?: NumberLike;
  /** Use the variable's default range when none is typed. Default true. Set false to show "low" and "high" instead. */
  useDefaultRange?: boolean;
  /** Metres. Shown in the caption for variables that have depth levels. */
  depth?: number;
  /** YYYY-MM-DD, shown in the caption. */
  date?: string;
  /** Replace the built-in colours (low to high), for example your own palette. */
  colours?: string[];
  orientation?: "horizontal" | "vertical";
  /** Number of labelled ticks, 2 to 9. Default 5. */
  ticks?: number;
  /** Length of the colour bar in pixels. Default 260 (horizontal) or 200 (vertical). */
  length?: number;
  /** "light" is dark text on a light panel. "dark" suits a dark globe. */
  tone?: "light" | "dark";
  /** Overrides the automatic title, for example "Sea temperature". */
  title?: string;
  /** Extra Tailwind classes, for position and spacing. */
  className?: string;
  /** Inline styles, if you need them. */
  style?: CSSProperties;
}

export default function OceanLegend({
  variable,
  colourmap = "thermal",
  reverse = false,
  rangeMin,
  rangeMax,
  useDefaultRange = true,
  depth,
  date,
  colours,
  orientation = "horizontal",
  ticks = 5,
  length,
  tone = "light",
  title,
  className = "",
  style,
}: OceanLegendProps) {
  const info = VARIABLES[variable];
  const unit = UNITS[variable] ?? "";
  const vertical = orientation === "vertical";
  const barLength = length ?? (vertical ? 400 : 310);
  const t = TONE[tone];

  // Colours, low to high. Reverse flips them, like the map does.
  const custom = colours && colours.length >= 2 ? colours : undefined;
  const builtIn = COLOUR_STOPS[colourmap];
  const usingFallback = !custom && !builtIn;
  const base: string[] = custom ?? builtIn ?? (COLOUR_STOPS.thermal as string[]);
  const stops = reverse ? [...base].reverse() : base;
  const gradient = `linear-gradient(${vertical ? "to top" : "to right"}, ${stops.join(", ")})`;

  // Numbers on the bar
  const resolved = resolveRange(variable, rangeMin, rangeMax, useDefaultRange);
  const rMin = resolved.min;
  const rMax = resolved.max;
  const validRange = rMin !== undefined && rMax !== undefined;
  const count = Math.max(2, Math.min(9, Math.round(ticks)));

  let labels: Array<{ text: string; pct: number }>;
  if (rMin !== undefined && rMax !== undefined) {
    const values = Array.from({ length: count }, (_, i) => rMin + ((rMax - rMin) * i) / (count - 1));
    const text = formatTicks(values);
    labels = values.map((_, i) => ({ text: text[i], pct: (i / (count - 1)) * 100 }));
  } else {
    labels = [
      { text: "low", pct: 0 },
      { text: "high", pct: 100 },
    ];
  }

  // Caption: where and when
  const caption: string[] = [];
  if (info.hasDepth) {
    if (depth !== undefined && Number.isFinite(depth)) caption.push(`Depth ${depth.toFixed(depth < 10 ? 1 : 0)} m`);
  } else if (WHERE[variable]) {
    caption.push(WHERE[variable] as string);
  }
  if (date) caption.push(date);

  let note = "";
  const what = info.label.toLowerCase();
  if (resolved.source === "invalid") note = `${resolved.message}${useDefaultRange ? " Showing the default range." : ""}`;
  else if (resolved.source === "partial") note = `One limit entered. The other is the default for ${what}.`;
  else if (resolved.source === "default") note = `Default range for ${what}. Pass the same range to the map so the colours match.`;
  else if (resolved.source === "none") note = "Automatic colour range. Enter a minimum and maximum to see values.";
  if (usingFallback) {
    note += (note ? " " : "") + `Colours for "${colourmap}" are not built in, so this bar is only a guide. Pass your own list in the colours prop.`;
  }

  const description =
    `${title ?? info.label}${unit ? `, ${unit}` : ""}. ` +
    (validRange ? `From ${labels[0].text} to ${labels[labels.length - 1].text}. ` : "Low to high. ") +
    `Colour set ${colourmap}${reverse ? ", reversed" : ""}.`;

  // Layout defaults are added only when your className does not set them, so
  // classes like hidden, w-0, md:w-[27vw] or rounded-xl always take effect.
  // (Two Tailwind classes for the same property are decided by stylesheet
  // order, not by their order in className.)
  const sets = (prefix: string) => new RegExp(`(^|\\s)([a-z0-9-]+:)*${prefix}`).test(className);
  const widthDefault = sets("w-") || sets("inline") || sets("block") || sets("flex") ? "" : "w-fit";
  const roundedDefault = sets("rounded") ? "" : "rounded-lg";

  const panelClass = `box-border border px-3 pb-2.5 pt-2 font-sans text-xs leading-snug ${widthDefault} ${roundedDefault} ${t.panel} ${className}`;
  const barClass = `rounded-[3px] border ${t.bar} ${vertical ? "w-3.5" : "h-3.5"}`;

  return (
    <div className={panelClass} style={style} role="img" aria-label={description}>
      <div className="text-[13px] font-semibold">
        {title ?? info.label} {unit && <span className={`font-normal ${t.muted}`}>({unit})</span>}
      </div>
      {caption.length > 0 && <div className={`mb-1.5 ${t.muted}`}>{caption.join(" · ")}</div>}

      {vertical ? (
        <div className={`flex gap-1.5 py-[7px] ${caption.length ? "" : "mt-1.5"}`}>
          <div className={barClass} style={{ height: barLength, background: gradient }} />
          <div className="relative min-w-[34px]" style={{ height: barLength }}>
            {labels.map((l) => (
              <div key={l.pct} className="absolute left-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${l.pct}%` }}>
                <span className={t.muted}>– </span>
                {l.text}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={caption.length ? "" : "mt-1.5"}>
          <div className={barClass} style={{ width: barLength, background: gradient }} />
          <div className="relative h-7" style={{ width: barLength }}>
            {labels.map((l, i) => {
              const last = i === labels.length - 1;
              const placement = i === 0 ? "items-start translate-x-0" : last ? "items-end -translate-x-full" : "items-center -translate-x-1/2";
              return (
                <div key={l.pct} className={`absolute top-0 flex flex-col whitespace-nowrap text-center ${placement}`} style={{ left: `${l.pct}%` }}>
                  <div className={`h-1 w-px ${t.tick}`} />
                  {l.text}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {note && <div className={`mt-0.5 text-[11px] ${t.muted}`}>{note}</div>}
    </div>
  );
}
