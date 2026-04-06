"use client";

import {
  BarChart3,
  CalendarRange,
  LoaderCircle,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

import { Expense } from "@/services/api.mock";
import { AnnualInsightPoint, MonthlyInsightPoint } from "@/app/insights/types";
import { useExpenseInsights } from "@/app/insights/hooks/use-expense-insights";

const CHART_HEIGHT = 360;
const CHART_MARGIN = { top: 20, right: 24, bottom: 54, left: 58 };
const SERIES_COLORS = ["#0ea5e9", "#22c55e", "#f59e0b"];

interface InsightfulTransitionsPanelProps {
  expenses: Expense[];
}

interface BarGeometry<TPoint> {
  point: TPoint;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MorphOrigin {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TooltipState {
  x: number;
  y: number;
  title: string;
  totalCents: number;
  growthYoY: number | null;
  growthMoM?: number | null;
  context: string;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const formatCurrency = (amountCents: number) =>
  currencyFormatter.format(amountCents / 100);

const formatGrowth = (growth: number | null) =>
  growth === null ? "n/a" : percentFormatter.format(growth);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const findTopCategoryInsight = (
  byCategory: Record<string, number>,
  totalCents: number,
) => {
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];

  if (!topCategory || totalCents === 0) {
    return "No category signal for this period.";
  }

  const [category, value] = topCategory;
  const share = (value / totalCents) * 100;

  return `${category} drove ${share.toFixed(0)}% of spend in this period.`;
};

const buildLinePath = (points: Array<{ x: number; y: number }>) =>
  points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(" ");

const useContainerWidth = (initial = 920) => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next) {
        setWidth(next);
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
};

const GrowthLine = ({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) => {
  if (value === null) {
    return (
      <p className="text-xs text-slate-500">
        {label}: <span className="font-medium text-slate-400">n/a</span>
      </p>
    );
  }

  const isUp = value >= 0;

  return (
    <p
      className={`text-xs font-medium flex items-center gap-1 ${isUp ? "text-emerald-600" : "text-rose-600"}`}
    >
      {isUp ? (
        <TrendingUp className="w-3.5 h-3.5" />
      ) : (
        <TrendingDown className="w-3.5 h-3.5" />
      )}
      {label}: {formatGrowth(value)}
    </p>
  );
};

export function InsightfulTransitionsPanel({
  expenses,
}: InsightfulTransitionsPanelProps) {
  const { insights, isProcessing } = useExpenseInsights(expenses);
  const { ref: chartRef, width: chartWidth } = useContainerWidth();

  const [view, setView] = useState<"annual" | "monthly">("annual");
  const [activeYear, setActiveYear] = useState<number | null>(null);
  const [morphOrigin, setMorphOrigin] = useState<MorphOrigin | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    if (!insights.years.length) {
      setActiveYear(null);
      return;
    }

    setActiveYear((previous) => {
      if (previous !== null && insights.years.includes(previous)) {
        return previous;
      }

      return insights.years[insights.years.length - 1];
    });
  }, [insights.years]);

  const innerWidth = Math.max(
    chartWidth - CHART_MARGIN.left - CHART_MARGIN.right,
    240,
  );
  const innerHeight = CHART_HEIGHT - CHART_MARGIN.top - CHART_MARGIN.bottom;
  const baselineY = CHART_MARGIN.top + innerHeight;

  const annualBars = useMemo<BarGeometry<AnnualInsightPoint>[]>(() => {
    const points = insights.annual;
    if (!points.length) {
      return [];
    }

    const maxValue = Math.max(insights.maxAnnualCents, 1);
    const slot = innerWidth / points.length;
    const barWidth = Math.min(Math.max(slot * 0.62, 24), 88);

    return points.map((point, index) => {
      const height = (point.totalCents / maxValue) * innerHeight;
      const x = CHART_MARGIN.left + index * slot + (slot - barWidth) / 2;
      const y = baselineY - height;
      return { point, x, y, width: barWidth, height };
    });
  }, [
    baselineY,
    innerHeight,
    innerWidth,
    insights.annual,
    insights.maxAnnualCents,
  ]);

  const selectedYear =
    activeYear ?? insights.years[insights.years.length - 1] ?? null;
  const monthlyPoints =
    selectedYear !== null ? (insights.monthlyByYear[selectedYear] ?? []) : [];

  const monthlyBars = useMemo<BarGeometry<MonthlyInsightPoint>[]>(() => {
    if (!monthlyPoints.length) {
      return [];
    }

    const maxValue = Math.max(
      ...monthlyPoints.map((point) => point.totalCents),
      1,
    );
    const slot = innerWidth / monthlyPoints.length;
    const barWidth = Math.min(Math.max(slot * 0.58, 14), 42);

    return monthlyPoints.map((point, index) => {
      const height = (point.totalCents / maxValue) * innerHeight;
      const x = CHART_MARGIN.left + index * slot + (slot - barWidth) / 2;
      const y = baselineY - height;

      return { point, x, y, width: barWidth, height };
    });
  }, [baselineY, innerHeight, innerWidth, monthlyPoints]);

  const topCategorySeries = useMemo(() => {
    return insights.topCategories.slice(0, 2);
  }, [insights.topCategories]);

  const categoryPaths = useMemo(() => {
    if (!monthlyBars.length) {
      return [];
    }

    const maxValue = Math.max(
      ...monthlyBars.map((bar) => bar.point.totalCents),
      1,
    );

    return topCategorySeries.map((category) => {
      const points = monthlyBars.map((bar) => {
        const value = bar.point.byCategory[category] ?? 0;
        const y = baselineY - (value / maxValue) * innerHeight;
        return {
          x: bar.x + bar.width / 2,
          y,
          value,
          label: bar.point.label,
          total: bar.point.totalCents,
          month: bar.point.month,
          year: bar.point.year,
        };
      });

      return {
        category,
        points,
        path: buildLinePath(points),
      };
    });
  }, [baselineY, innerHeight, monthlyBars, topCategorySeries]);

  const yTicks = useMemo(() => {
    const bars = view === "annual" ? annualBars : monthlyBars;
    const maxValue = Math.max(
      ...bars.map((bar) => bar.point.totalCents),
      view === "annual" ? insights.maxAnnualCents : insights.maxMonthlyCents,
      1,
    );

    return Array.from({ length: 5 }, (_, index) => {
      const ratio = index / 4;
      const value = Math.round(maxValue * (1 - ratio));
      const y = CHART_MARGIN.top + innerHeight * ratio;
      return { y, value };
    });
  }, [
    annualBars,
    innerHeight,
    insights.maxAnnualCents,
    insights.maxMonthlyCents,
    monthlyBars,
    view,
  ]);

  const showTooltip = (next: TooltipState) => setTooltip(next);

  const hideTooltip = () => setTooltip(null);

  const pivotToMonthly = (year: number, origin?: MorphOrigin) => {
    setActiveYear(year);
    setMorphOrigin(origin ?? null);
    setTooltip(null);
    setView("monthly");
  };

  const tooltipPosition = useMemo(() => {
    if (!tooltip) {
      return null;
    }

    const x = clamp(tooltip.x, 140, Math.max(chartWidth - 140, 140));
    const y = clamp(tooltip.y - 14, 70, CHART_HEIGHT - 36);
    return { x, y };
  }, [chartWidth, tooltip]);

  return (
    <section className="card p-5 md:p-6 border-indigo-100 bg-gradient-to-b from-white to-indigo-50/25">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            Insightful Transitions
            {isProcessing && (
              <LoaderCircle className="w-4 h-4 animate-spin text-indigo-500" />
            )}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Pivot between yearly aggregates and monthly continuity without
            losing context.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setView("annual");
              setTooltip(null);
            }}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "annual" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4" /> Annual
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedYear === null) {
                return;
              }

              const source = annualBars.find(
                (bar) => bar.point.year === selectedYear,
              );
              pivotToMonthly(
                selectedYear,
                source
                  ? {
                      x: source.x,
                      y: source.y,
                      width: source.width,
                      height: source.height,
                    }
                  : undefined,
              );
            }}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === "monthly" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <CalendarRange className="w-4 h-4" /> Monthly
            </span>
          </button>
        </div>
      </div>

      {view === "monthly" && insights.years.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {insights.years.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => {
                const source = annualBars.find(
                  (bar) => bar.point.year === year,
                );
                pivotToMonthly(
                  year,
                  source
                    ? {
                        x: source.x,
                        y: source.y,
                        width: source.width,
                        height: source.height,
                      }
                    : undefined,
                );
              }}
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                year === selectedYear
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-200 hover:text-indigo-600"
              }`}
            >
              {year}
            </button>
          ))}
        </div>
      )}

      {!insights.annual.length ? (
        <div className="h-[280px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg bg-white/70">
          Not enough data yet to generate analytics.
        </div>
      ) : (
        <div
          ref={chartRef}
          className="relative rounded-lg border border-slate-200 bg-white p-3 md:p-4"
        >
          <svg
            viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}
            className="w-full h-[360px]"
            role="img"
            aria-label={
              view === "annual"
                ? "Annual expense bars. Focus bars for YoY insights."
                : `Monthly expense continuity for ${selectedYear}. Focus bars for MoM and YoY insights.`
            }
          >
            <defs>
              <pattern
                id="gap-pattern"
                patternUnits="userSpaceOnUse"
                width="6"
                height="6"
                patternTransform="rotate(35)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  stroke="#cbd5e1"
                  strokeWidth="2"
                />
              </pattern>
            </defs>

            {yTicks.map((tick) => (
              <g key={tick.y}>
                <line
                  x1={CHART_MARGIN.left}
                  y1={tick.y}
                  x2={chartWidth - CHART_MARGIN.right}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 6"
                />
                <text
                  x={CHART_MARGIN.left - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#64748b"
                  fontSize="11"
                >
                  {formatCurrency(tick.value)}
                </text>
              </g>
            ))}

            <AnimatePresence mode="wait">
              {view === "annual" ? (
                <motion.g
                  key="annual-view"
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {annualBars.map((bar) => (
                    <g key={bar.point.year}>
                      <motion.rect
                        rx={8}
                        initial={{ y: baselineY, height: 0 }}
                        animate={{
                          x: bar.x,
                          y: bar.y,
                          width: bar.width,
                          height: bar.height,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 220,
                          damping: 24,
                        }}
                        fill={
                          bar.point.year === selectedYear
                            ? "#4f46e5"
                            : "#94a3b8"
                        }
                        opacity={bar.point.year === selectedYear ? 1 : 0.82}
                        style={{ cursor: "pointer" }}
                        role="button"
                        tabIndex={0}
                        aria-label={`${bar.point.year}: ${formatCurrency(
                          bar.point.totalCents,
                        )}, YoY ${formatGrowth(bar.point.growthYoY)}.`}
                        onClick={() =>
                          pivotToMonthly(bar.point.year, {
                            x: bar.x,
                            y: bar.y,
                            width: bar.width,
                            height: bar.height,
                          })
                        }
                        onMouseEnter={() =>
                          showTooltip({
                            x: bar.x + bar.width / 2,
                            y: bar.y,
                            title: `${bar.point.year}`,
                            totalCents: bar.point.totalCents,
                            growthYoY: bar.point.growthYoY,
                            context: findTopCategoryInsight(
                              bar.point.byCategory,
                              bar.point.totalCents,
                            ),
                          })
                        }
                        onMouseLeave={hideTooltip}
                        onFocus={() =>
                          showTooltip({
                            x: bar.x + bar.width / 2,
                            y: bar.y,
                            title: `${bar.point.year}`,
                            totalCents: bar.point.totalCents,
                            growthYoY: bar.point.growthYoY,
                            context: findTopCategoryInsight(
                              bar.point.byCategory,
                              bar.point.totalCents,
                            ),
                          })
                        }
                        onBlur={hideTooltip}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            pivotToMonthly(bar.point.year, {
                              x: bar.x,
                              y: bar.y,
                              width: bar.width,
                              height: bar.height,
                            });
                          }
                        }}
                      />
                      <text
                        x={bar.x + bar.width / 2}
                        y={baselineY + 22}
                        textAnchor="middle"
                        fill="#334155"
                        fontSize="12"
                      >
                        {bar.point.label}
                      </text>
                    </g>
                  ))}
                </motion.g>
              ) : (
                <motion.g
                  key={`monthly-view-${selectedYear}`}
                  initial={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {monthlyBars.map((bar, index) => (
                    <g key={`${bar.point.year}-${bar.point.month}`}>
                      <motion.rect
                        rx={6}
                        initial={
                          morphOrigin
                            ? {
                                x:
                                  morphOrigin.x +
                                  (index * morphOrigin.width) /
                                    monthlyBars.length,
                                y: morphOrigin.y,
                                width: Math.max(
                                  morphOrigin.width / monthlyBars.length - 1.2,
                                  2,
                                ),
                                height: morphOrigin.height,
                              }
                            : {
                                x: bar.x,
                                y: baselineY,
                                width: bar.width,
                                height: 0,
                              }
                        }
                        animate={{
                          x: bar.x,
                          y: bar.y,
                          width: bar.width,
                          height: bar.height,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 210,
                          damping: 24,
                          delay: index * 0.012,
                        }}
                        fill={bar.point.isGap ? "url(#gap-pattern)" : "#6366f1"}
                        opacity={bar.point.isGap ? 0.48 : 0.9}
                        role="button"
                        tabIndex={0}
                        aria-label={`${bar.point.label} ${bar.point.year}: ${formatCurrency(
                          bar.point.totalCents,
                        )}, MoM ${formatGrowth(bar.point.growthMoM)}, YoY ${formatGrowth(
                          bar.point.growthYoY,
                        )}.`}
                        onMouseEnter={() =>
                          showTooltip({
                            x: bar.x + bar.width / 2,
                            y: bar.y,
                            title: `${bar.point.label} ${bar.point.year}`,
                            totalCents: bar.point.totalCents,
                            growthYoY: bar.point.growthYoY,
                            growthMoM: bar.point.growthMoM,
                            context: bar.point.isGap
                              ? "Gap month detected: continuity preserved with a zero-spend slot."
                              : findTopCategoryInsight(
                                  bar.point.byCategory,
                                  bar.point.totalCents,
                                ),
                          })
                        }
                        onMouseLeave={hideTooltip}
                        onFocus={() =>
                          showTooltip({
                            x: bar.x + bar.width / 2,
                            y: bar.y,
                            title: `${bar.point.label} ${bar.point.year}`,
                            totalCents: bar.point.totalCents,
                            growthYoY: bar.point.growthYoY,
                            growthMoM: bar.point.growthMoM,
                            context: bar.point.isGap
                              ? "Gap month detected: continuity preserved with a zero-spend slot."
                              : findTopCategoryInsight(
                                  bar.point.byCategory,
                                  bar.point.totalCents,
                                ),
                          })
                        }
                        onBlur={hideTooltip}
                      />
                      <text
                        x={bar.x + bar.width / 2}
                        y={baselineY + 18}
                        textAnchor="middle"
                        fill="#334155"
                        fontSize="11"
                      >
                        {bar.point.label}
                      </text>
                    </g>
                  ))}

                  {categoryPaths.map((series, index) => (
                    <g key={series.category}>
                      <motion.path
                        d={series.path}
                        fill="none"
                        stroke={SERIES_COLORS[index % SERIES_COLORS.length]}
                        strokeWidth={2.3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.95 }}
                        transition={{
                          duration: 0.8,
                          delay: 0.16 + index * 0.08,
                        }}
                      />
                      {series.points.map((point) => (
                        <motion.circle
                          key={`${series.category}-${point.month}`}
                          cx={point.x}
                          cy={point.y}
                          r={3.2}
                          fill={SERIES_COLORS[index % SERIES_COLORS.length]}
                          stroke="#fff"
                          strokeWidth={1}
                          tabIndex={0}
                          aria-label={`${series.category} in ${point.label}: ${formatCurrency(
                            point.value,
                          )}.`}
                          onMouseEnter={() =>
                            showTooltip({
                              x: point.x,
                              y: point.y,
                              title: `${series.category} · ${point.label} ${point.year}`,
                              totalCents: point.value,
                              growthYoY: null,
                              growthMoM: null,
                              context:
                                point.total > 0
                                  ? `${(
                                      (point.value / point.total) *
                                      100
                                    ).toFixed(
                                      0,
                                    )}% of monthly spend came from ${series.category}.`
                                  : "No monthly spend baseline available.",
                            })
                          }
                          onMouseLeave={hideTooltip}
                          onFocus={() =>
                            showTooltip({
                              x: point.x,
                              y: point.y,
                              title: `${series.category} · ${point.label} ${point.year}`,
                              totalCents: point.value,
                              growthYoY: null,
                              growthMoM: null,
                              context:
                                point.total > 0
                                  ? `${(
                                      (point.value / point.total) *
                                      100
                                    ).toFixed(
                                      0,
                                    )}% of monthly spend came from ${series.category}.`
                                  : "No monthly spend baseline available.",
                            })
                          }
                          onBlur={hideTooltip}
                        />
                      ))}
                    </g>
                  ))}
                </motion.g>
              )}
            </AnimatePresence>

            <line
              x1={CHART_MARGIN.left}
              y1={baselineY}
              x2={chartWidth - CHART_MARGIN.right}
              y2={baselineY}
              stroke="#cbd5e1"
            />
          </svg>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-indigo-500" />
              Total Spend
            </span>
            {view === "monthly" &&
              topCategorySeries.map((category, index) => (
                <span
                  key={category}
                  className="inline-flex items-center gap-1.5"
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor:
                        SERIES_COLORS[index % SERIES_COLORS.length],
                    }}
                  />
                  {category}
                </span>
              ))}
            {view === "monthly" && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-slate-200 border border-slate-400" />
                Gap Month
              </span>
            )}
          </div>

          {tooltip && tooltipPosition && (
            <div
              className="pointer-events-none absolute z-30 w-60 rounded-lg border border-slate-200 bg-white/95 shadow-lg backdrop-blur px-3 py-2"
              style={{
                left: tooltipPosition.x,
                top: tooltipPosition.y,
                transform: "translate(-50%, -100%)",
              }}
            >
              <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">
                {tooltip.title}
              </p>
              <p className="font-semibold text-slate-900 mb-1">
                {formatCurrency(tooltip.totalCents)}
              </p>
              <div className="space-y-0.5 mb-1.5">
                {"growthMoM" in tooltip && (
                  <GrowthLine label="MoM" value={tooltip.growthMoM ?? null} />
                )}
                <GrowthLine label="YoY" value={tooltip.growthYoY} />
              </div>
              <p className="text-xs text-slate-600">{tooltip.context}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
