import * as React from "react";
import {
  Button,
  DataTable,
  EmptyState,
  Panel,
  SectionHeader,
  Skeleton,
  Stat,
  cn,
  useBlocosLocale,
  type BlocosFormat,
  type Column,
} from "@blocos/ui";
import { CalendarRange, Download, LineChart } from "lucide-react";
import { BlockFrame, type BlockProps } from "../shared/index.js";
import { reportsDailyRecipe } from "./reports-daily.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

/** Variacao visual: o grafico da serie diaria ou a tabela dia a dia. */
export type ReportsDailyVariant = "chart" | "table";

/** Tom do token usado na serie do grafico. */
export type ReportsDailyTone = "accent" | "success" | "warn" | "danger" | "info" | "neutral";

/** Como o valor da metrica e escrito: contagem ou dinheiro (em centavos). */
export type ReportsDailyFormat = "number" | "currency";

export interface ReportsDailyMetric {
  /** Id estavel da metrica (ex.: "consultas"). */
  id: string;
  /** Rotulo visivel (ex.: "Consultas"). */
  label: string;
  /** Tom do token na serie do grafico. */
  tone?: ReportsDailyTone;
  /**
   * Cor literal. A SERIE DO GRAFICO e o unico lugar onde ela e aceita
   * (e ainda assim o token e o preferred); em qualquer outro lugar use o token.
   */
  color?: string;
  /** Formato do valor na tabela e nos totais do periodo. */
  format?: ReportsDailyFormat;
}

export interface ReportsDailyPoint {
  /** Dia local do programa (YYYY-MM-DD). */
  day: string;
  /** Valor de cada metrica neste dia (o id da metrica e a chave). */
  values: Record<string, number>;
}

export interface ReportsDailyPeriodOption {
  /** Id do atalho de periodo (ex.: "7d", "mes", "mes-passado"). */
  id: string;
  /** Rotulo visivel do atalho. */
  label: string;
  /** Inicio do periodo (YYYY-MM-DD). */
  from: string;
  /** Fim do periodo (YYYY-MM-DD). */
  to: string;
}

export interface ReportsDailyData {
  /** A serie diaria do programa. */
  points: ReportsDailyPoint[];
  /** As metricas medidas na serie. */
  metrics: ReportsDailyMetric[];
  /** Periodo em exibicao. */
  period: { from: string; to: string };
  /** Atalhos de periodo (o filtro da tela). */
  periodOptions?: ReportsDailyPeriodOption[];
  /** Totais do periodo por metrica. Padrao: somados a partir da serie. */
  totals?: Record<string, number>;
  /** Dia de referencia (YYYY-MM-DD). O eixo destaca esse dia. */
  today?: string;
  /** Botao de exportar (acao `report.export`). Padrao: sim. */
  canExport?: boolean;
  /** Filtro de periodo (acao `report.period.change`). Padrao: sim. */
  canChangePeriod?: boolean;
}

/* ------------------------------------------------------------------ */
/* Tokens da serie                                                      */
/* ------------------------------------------------------------------ */

/** Tom -> classe de preenchimento do SVG (tokens do design system). */
const TONE_FILL: Record<ReportsDailyTone, string> = {
  accent: "fill-accent",
  success: "fill-success",
  warn: "fill-warn",
  danger: "fill-danger",
  info: "fill-info",
  neutral: "fill-fg-muted",
};

/** Tom -> classe do marcador da legenda. */
const TONE_DOT: Record<ReportsDailyTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warn: "bg-warn",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-fg-muted",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** "01/03" — rotulo curto do dia no eixo. */
function dayLabel(day: string): string {
  const [, month = "", d = ""] = day.split("-");
  return `${d}/${month}`;
}

/** "01/03/2024" — rotulo do dia com ano (periodo e tabela). */
function fullDayLabel(day: string): string {
  const [year = "", month = "", d = ""] = day.split("-");
  return `${d}/${month}/${year}`;
}

/** Valor da metrica no formato dela (contagem ou dinheiro em centavos). */
function formatValue(L: BlocosFormat, metric: ReportsDailyMetric, value: number): string {
  if (metric.format === "currency") return L.money(value, { showCents: false });
  return new Intl.NumberFormat(L.config.locale).format(value);
}

/** Rotulo do eixo: compacto quando o numero e grande. */
function formatAxis(L: BlocosFormat, metric: ReportsDailyMetric, value: number): string {
  if (metric.format === "currency") return L.money(value, { compact: true, showCents: false });
  return new Intl.NumberFormat(L.config.locale, {
    notation: value >= 10000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Media da metrica por dia do periodo. */
function formatAverage(L: BlocosFormat, metric: ReportsDailyMetric, total: number, days: number): string {
  if (days <= 0) return "-";
  const average = total / days;
  if (metric.format === "currency") return L.money(Math.round(average), { showCents: false });
  return new Intl.NumberFormat(L.config.locale, { maximumFractionDigits: 1 }).format(average);
}

/** Resumo do dia com todas as metricas (tooltip do grafico). */
function dayTooltip(L: BlocosFormat, metrics: ReportsDailyMetric[], point: ReportsDailyPoint): string {
  const values = metrics
    .map((metric) => `${metric.label}: ${formatValue(L, metric, point.values[metric.id] ?? 0)}`)
    .join(" · ");
  return `${fullDayLabel(point.day)} · ${values}`;
}

/** Teto "bonito" do eixo: 1, 2, 5 x 10^n. */
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 5, 10]) if (step * pow >= value) return step * pow;
  return 10 * pow;
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function ReportsDaily(props: BlockProps<ReportsDailyData, ReportsDailyVariant>) {
  const {
    data,
    onAction,
    variant = "chart",
    state = "success",
    connectors,
    onRequestConnector,
    className,
  } = props;

  const L = useBlocosLocale();
  const { t } = L;

  const points = data.points ?? [];
  const metrics = data.metrics ?? [];
  const period = data.period ?? { from: "", to: "" };
  const periodOptions = data.periodOptions ?? [];

  /** Metrica em foco no grafico. Cada metrica tem seu proprio eixo. */
  const [metricId, setMetricId] = React.useState<string | null>(null);
  const activeMetric = metrics.find((metric) => metric.id === metricId) ?? metrics[0];

  const effectiveState =
    state === "success" && (points.length === 0 || metrics.length === 0) ? "empty" : state;

  /** Totais do periodo: os que o host mandou ou a soma da serie. */
  const totals = React.useMemo(() => {
    const acc: Record<string, number> = {};
    for (const metric of metrics) {
      acc[metric.id] =
        data.totals?.[metric.id] ??
        points.reduce((sum, point) => sum + (point.values[metric.id] ?? 0), 0);
    }
    return acc;
  }, [data.totals, metrics, points]);

  const lastOption = periodOptions[periodOptions.length - 1];

  return (
    <BlockFrame
      state={effectiveState}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      className={className}
      recipe={reportsDailyRecipe}
      onAction={onAction}
      loading={<DailySkeleton />}
      empty={
        <EmptyState
          icon={<CalendarRange className="h-5 w-5" aria-hidden />}
          title={t("reportsDaily.emptyTitle", "Sem movimento no periodo")}
          description={t(
            "reportsDaily.emptyDescription",
            "Nao ha movimento neste periodo. Escolha outro intervalo para ver a serie diaria do programa.",
          )}
          action={
            lastOption ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  onAction?.("report.period.change", {
                    preset: lastOption.id,
                    from: lastOption.from,
                    to: lastOption.to,
                  })
                }
              >
                {t("reportsDaily.emptyAction", "Ver o periodo mais recente")}
              </Button>
            ) : undefined
          }
        />
      }
    >
      <div className="@container flex flex-col gap-4">
        <SectionHeader
          eyebrow={t("reportsDaily.eyebrow", "Relatorios")}
          title={t("reportsDaily.title", "Serie diaria")}
          description={t(
            "reportsDaily.description",
            "A serie diaria do programa de {from} a {to}. Cada metrica tem o seu proprio eixo.",
            { from: fullDayLabel(period.from), to: fullDayLabel(period.to) },
          )}
          actions={
            data.canExport === false ? undefined : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download size={14} aria-hidden />}
                onClick={() =>
                  onAction?.("report.export", {
                    report: "daily",
                    from: period.from,
                    to: period.to,
                    format: "csv",
                    metrics: metrics.map((metric) => metric.id),
                  })
                }
              >
                {t("reportsDaily.export", "Exportar")}
              </Button>
            )
          }
        />

        <PeriodBar
          options={periodOptions}
          period={period}
          canChange={data.canChangePeriod !== false}
          onChange={(option) =>
            onAction?.("report.period.change", {
              preset: option.id,
              from: option.from,
              to: option.to,
            })
          }
        />

        <div className="grid grid-cols-1 gap-3 @[520px]:grid-cols-2 @[880px]:grid-cols-4">
          {metrics.map((metric) => (
            <Stat
              key={metric.id}
              label={metric.label}
              value={formatValue(L, metric, totals[metric.id] ?? 0)}
              hint={t("reportsDaily.perDay", "{value} por dia", {
                value: formatAverage(L, metric, totals[metric.id] ?? 0, points.length),
              })}
              icon={<LineChart size={14} aria-hidden />}
            />
          ))}
        </div>

        {variant === "chart" ? (
          <>
            <MetricPicker
              metrics={metrics}
              activeId={activeMetric?.id ?? ""}
              onSelect={setMetricId}
            />
            {activeMetric ? (
              <DailyChartFigure
                points={points}
                metrics={metrics}
                metric={activeMetric}
                period={period}
                total={totals[activeMetric.id] ?? 0}
                today={data.today}
                L={L}
              />
            ) : null}
            <DailyTextTable points={points} metrics={metrics} L={L} />
          </>
        ) : null}

        {variant === "table" ? (
          <Panel tone="outline" padding="none">
            <DataTable
              columns={dailyColumns(L, metrics)}
              rows={points}
              rowKey={(row) => row.day}
              empty={
                <p className="bloco-caption p-4 text-fg-muted">
                  {t("reportsDaily.tableEmpty", "Sem movimento neste periodo.")}
                </p>
              }
            />
          </Panel>
        ) : null}
      </div>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Filtro de periodo                                                    */
/* ------------------------------------------------------------------ */

function PeriodBar({
  options,
  period,
  canChange,
  onChange,
}: {
  options: ReportsDailyPeriodOption[];
  period: { from: string; to: string };
  canChange: boolean;
  onChange: (option: ReportsDailyPeriodOption) => void;
}) {
  const { t } = useBlocosLocale();

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
      {canChange && options.length > 0 ? (
        <div
          role="group"
          aria-label={t("reportsDaily.periodGroup", "Periodo do relatorio")}
          className="flex flex-wrap items-center gap-1.5"
        >
          {options.map((option) => {
            const active = option.from === period.from && option.to === period.to;
            return (
              <Button
                key={option.id}
                size="sm"
                variant={active ? "secondary" : "ghost"}
                aria-pressed={active}
                onClick={() => onChange(option)}
              >
                {option.label}
              </Button>
            );
          })}
        </div>
      ) : null}
      <p className="bloco-callout text-fg-muted md:ml-auto">
        {t("reportsDaily.showing", "Mostrando {from} a {to}", {
          from: fullDayLabel(period.from),
          to: fullDayLabel(period.to),
        })}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Escolha da metrica (o grafico mostra uma por vez)                    */
/* ------------------------------------------------------------------ */

function MetricPicker({
  metrics,
  activeId,
  onSelect,
}: {
  metrics: ReportsDailyMetric[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useBlocosLocale();

  return (
    <div
      role="group"
      aria-label={t("reportsDaily.metricGroup", "Metrica do grafico")}
      className="flex flex-wrap items-center gap-1.5"
    >
      {metrics.map((metric) => {
        const active = metric.id === activeId;
        return (
          <Button
            key={metric.id}
            size="sm"
            variant={active ? "secondary" : "ghost"}
            aria-pressed={active}
            onClick={() => onSelect(metric.id)}
          >
            <span
              className={cn("inline-block h-2 w-2 shrink-0 rounded-full", TONE_DOT[metric.tone ?? "accent"])}
              style={metric.color ? { backgroundColor: metric.color } : undefined}
              aria-hidden
            />
            {metric.label}
          </Button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Grafico em SVG proprio (sem lib de chart)                           */
/* ------------------------------------------------------------------ */

const CHART_W = 720;
const CHART_H = 240;
const CHART_PAD = { top: 12, right: 12, bottom: 28, left: 44 };

function DailyChartFigure({
  points,
  metrics,
  metric,
  period,
  total,
  today,
  L,
}: {
  points: ReportsDailyPoint[];
  metrics: ReportsDailyMetric[];
  metric: ReportsDailyMetric;
  period: { from: string; to: string };
  total: number;
  today?: string;
  L: BlocosFormat;
}) {
  const { t } = L;

  const values = points.map((point) => point.values[metric.id] ?? 0);
  const max = niceMax(Math.max(0, ...values));
  const plotW = CHART_W - CHART_PAD.left - CHART_PAD.right;
  const plotH = CHART_H - CHART_PAD.top - CHART_PAD.bottom;
  const slot = plotW / Math.max(points.length, 1);
  const barW = Math.max(2, Math.min(28, slot * 0.6));
  const y = (value: number) => CHART_PAD.top + plotH - (value / max) * plotH;
  const xMid = (index: number) => CHART_PAD.left + slot * index + slot / 2;
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max].filter((value) => Number.isInteger(value));
  const labelEvery = Math.max(1, Math.ceil(points.length / 10));
  const fillClass = TONE_FILL[metric.tone ?? "accent"];
  const todayIndex = today ? points.findIndex((point) => point.day === today) : -1;

  /** Rotulos do eixo: um a cada N dias e sempre o dia de referencia. */
  const labelIndexes = new Set<number>();
  for (let index = 0; index < points.length; index += labelEvery) labelIndexes.add(index);
  if (todayIndex >= 0) labelIndexes.add(todayIndex);
  for (const index of [...labelIndexes]) {
    if (index !== todayIndex && Math.abs(index - todayIndex) <= 2) labelIndexes.delete(index);
  }

  const chartLabel = t(
    "reportsDaily.chartLabel",
    "{metric} por dia de {from} a {to}. Total no periodo: {total}.",
    {
      metric: metric.label,
      from: fullDayLabel(period.from),
      to: fullDayLabel(period.to),
      total: formatValue(L, metric, total),
    },
  );

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="bloco-headline">{metric.label}</figcaption>

      <div
        className="bloco-scroll overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label={t("reportsDaily.chartRegion", "Grafico da serie diaria")}
      >
        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          role="img"
          aria-label={chartLabel}
          className="block h-auto w-full min-w-[560px]"
        >
          {ticks.map((value) => (
            <g key={value}>
              <line
                x1={CHART_PAD.left}
                x2={CHART_W - CHART_PAD.right}
                y1={y(value)}
                y2={y(value)}
                strokeWidth={1}
                className="stroke-border"
              />
              <text
                x={CHART_PAD.left - 6}
                y={y(value) + 4}
                textAnchor="end"
                className="bloco-micro fill-fg-muted"
              >
                {formatAxis(L, metric, value)}
              </text>
            </g>
          ))}

          {points.map((point, index) => {
            const value = values[index] ?? 0;
            const x = xMid(index) - barW / 2;
            const top = y(value);
            const height = CHART_PAD.top + plotH - top;
            const radius = Math.max(0, Math.min(4, barW / 2, height));
            const isToday = index === todayIndex;
            return (
              <g key={point.day}>
                {value > 0 ? (
                  <path
                    d={`M${x},${top + height} V${top + radius} Q${x},${top} ${x + radius},${top} H${
                      x + barW - radius
                    } Q${x + barW},${top} ${x + barW},${top + radius} V${top + height} Z`}
                    className={fillClass}
                    style={metric.color ? { fill: metric.color } : undefined}
                  />
                ) : null}
                {labelIndexes.has(index) ? (
                  <text
                    x={xMid(index)}
                    y={CHART_H - 8}
                    textAnchor="middle"
                    className={isToday ? "bloco-micro fill-fg" : "bloco-micro fill-fg-muted"}
                  >
                    {dayLabel(point.day)}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Area de passar o mouse: o tooltip do dia (todas as metricas). */}
          {points.map((point, index) => (
            <rect
              key={`hit-${point.day}`}
              x={CHART_PAD.left + slot * index}
              y={CHART_PAD.top}
              width={slot}
              height={plotH}
              fill="none"
              pointerEvents="all"
            >
              <title>{dayTooltip(L, metrics, point)}</title>
            </rect>
          ))}
        </svg>
      </div>

      <p className="bloco-caption text-fg-muted">
        {t(
          "reportsDaily.chartHint",
          "Passe o cursor sobre um dia para ver os numeros de todas as metricas daquele dia.",
        )}
      </p>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Alternativa textual do grafico (leitores de tela, impressao)         */
/* ------------------------------------------------------------------ */

function DailyTextTable({
  points,
  metrics,
  L,
}: {
  points: ReportsDailyPoint[];
  metrics: ReportsDailyMetric[];
  L: BlocosFormat;
}) {
  const { t } = L;

  return (
    <table className="sr-only">
      <caption>{t("reportsDaily.tableCaption", "Serie diaria por dia")}</caption>
      <thead>
        <tr>
          <th scope="col">{t("reportsDaily.col.day", "Dia")}</th>
          {metrics.map((metric) => (
            <th key={metric.id} scope="col">
              {metric.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.day}>
            <th scope="row">{fullDayLabel(point.day)}</th>
            {metrics.map((metric) => (
              <td key={metric.id}>{formatValue(L, metric, point.values[metric.id] ?? 0)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------------ */
/* Skeleton de carregamento (a forma do conteudo)                      */
/* ------------------------------------------------------------------ */

const SKELETON_BARS = [
  "h-[35%]",
  "h-[62%]",
  "h-[48%]",
  "h-[80%]",
  "h-[55%]",
  "h-[30%]",
  "h-[70%]",
  "h-[45%]",
  "h-[58%]",
  "h-[38%]",
  "h-[66%]",
  "h-[50%]",
];

function DailySkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-[var(--r-md)]" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64" />
        </div>
      </div>
      <Panel tone="outline" className="flex flex-col gap-3">
        <Skeleton className="h-4 w-36" />
        <div className="flex h-[180px] items-end gap-1.5">
          {SKELETON_BARS.map((height, index) => (
            <Skeleton key={index} className={`flex-1 rounded-t-[var(--r-sm)] ${height}`} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Colunas                                                              */
/* ------------------------------------------------------------------ */

function dailyColumns(L: BlocosFormat, metrics: ReportsDailyMetric[]): Array<Column<ReportsDailyPoint>> {
  const columns: Array<Column<ReportsDailyPoint>> = [
    {
      key: "day",
      header: L.t("reportsDaily.col.day", "Dia"),
      render: (row) => <span className="tabular-nums text-fg">{fullDayLabel(row.day)}</span>,
    },
  ];

  for (const metric of metrics) {
    columns.push({
      key: metric.id,
      header: metric.label,
      align: "right",
      render: (row) => (
        <span className="tabular-nums">{formatValue(L, metric, row.values[metric.id] ?? 0)}</span>
      ),
    });
  }

  return columns;
}
