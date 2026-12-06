import * as React from "react";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Panel,
  SectionHeader,
  Stat,
  useBlocosLocale,
  type BlocosFormat,
  type Column,
} from "@blocos/ui";
import { BarChart3, Download, Percent, Ticket } from "lucide-react";
import { BlockFrame, requiresOf, rolesOf, type BlockProps } from "../shared/index.js";
import { financeOverviewRecipe } from "./finance-overview.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type FinanceOverviewVariant = "cards" | "chart" | "table";

export interface FinanceDayEntry {
  /** Data local (YYYY-MM-DD). */
  date: string;
  /** Receita do dia em centavos. */
  amountCents: number;
  sessions: number;
  attended: boolean;
}

export interface FinancePackageRow {
  name: string;
  /** Receita em centavos. */
  amountCents: number;
  sessions: number;
}

export interface FinanceOverviewData {
  /** Mes de referencia (YYYY-MM). */
  month: string;
  /** Receita do mes em centavos. */
  revenueCents: number;
  /** Receita do mes anterior em centavos (para comparacao). */
  previousRevenueCents?: number;
  /** Ticket medio em centavos. */
  ticketAverageCents: number;
  /** Taxa de comparecimento (0 a 1). */
  attendanceRate: number;
  paidSessions: number;
  scheduledSessions: number;
  days?: FinanceDayEntry[];
  byPackage?: FinancePackageRow[];
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** Meses em pt-BR. Cada nome tem a sua propria chave de traducao. */
const MONTHS: Array<{ key: string; label: string }> = [
  { key: "janeiro", label: "janeiro" },
  { key: "fevereiro", label: "fevereiro" },
  { key: "marco", label: "marco" },
  { key: "abril", label: "abril" },
  { key: "maio", label: "maio" },
  { key: "junho", label: "junho" },
  { key: "julho", label: "julho" },
  { key: "agosto", label: "agosto" },
  { key: "setembro", label: "setembro" },
  { key: "outubro", label: "outubro" },
  { key: "novembro", label: "novembro" },
  { key: "dezembro", label: "dezembro" },
];

function percent(L: BlocosFormat, rate: number): string {
  return `${(rate * 100).toLocaleString(L.config.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function revenueDelta(
  L: BlocosFormat,
  current: number,
  previous?: number,
): { value: string; direction: "up" | "down" | "flat" } {
  if (previous === undefined || previous === 0) {
    return { value: L.t("finance.noComparison", "sem comparacao"), direction: "flat" };
  }
  const diff = (current - previous) / previous;
  const sign = diff > 0 ? "+" : "";
  return {
    value: `${sign}${percent(L, diff)}`,
    direction: diff > 0 ? "up" : diff < 0 ? "down" : "flat",
  };
}

function dayLabel(date: string): string {
  const [, month = "", day = ""] = date.split("-");
  return `${day}/${month}`;
}

/**
 * Legenda do Stat de receita: a comparacao com o mes anterior fica aqui
 * (o bloco quebra em varias linhas) e o delta fica so com o percentual.
 */
function revenueHint(L: BlocosFormat, data: FinanceOverviewData): string {
  const delta = revenueDelta(L, data.revenueCents, data.previousRevenueCents);
  const sessions = L.t("finance.paidSessionsCount", "{count} sessoes pagas", {
    count: data.paidSessions,
  });
  if (delta.direction === "flat") return sessions;
  return `${L.t("finance.compared", "{value} vs mes anterior", { value: delta.value })} · ${sessions}`;
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function FinanceOverview(props: BlockProps<FinanceOverviewData, FinanceOverviewVariant>) {
  const {
    data,
    onAction,
    variant = "cards",
    state = "success",
    connectors,
    onRequestConnector,
    className,
  } = props;
  const L = useBlocosLocale();
  const { t, money } = L;

  const days = data.days ?? [];
  const byPackage = data.byPackage ?? [];

  const effectiveState = state === "success" && data.revenueCents === 0 && days.length === 0 ? "empty" : state;

  const monthLabel = (() => {
    const [year = "", month = ""] = data.month.split("-");
    const index = Number.parseInt(month ?? "", 10) - 1;
    const mes = MONTHS[index];
    const name = mes ? t(`finance.month.${mes.key}`, mes.label) : month;
    return t("finance.monthLabel", "{month} de {year}", { month: name, year });
  })();

  return (
    <BlockFrame
      state={effectiveState}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      className={className}
        recipe={financeOverviewRecipe}
        onAction={onAction}
        empty={
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" aria-hidden />}
            title={t("finance.emptyTitle", "Sem lancamentos neste mes")}
            description={t(
              "finance.emptyDescription",
              "A receita e o comparecimento chegam sozinhos assim que houver atendimento pago no mes.",
            )}
          />
        }
      >
      <div className="@container flex flex-col gap-4">
        <SectionHeader
          eyebrow={t("finance.eyebrow", "Financeiro")}
          title={t("finance.title", "Visao financeira")}
          description={t(
            "finance.description",
            "Receita, ticket medio e comparecimento de {month}. Valores em centavos, exibidos em BRL.",
            { month: monthLabel },
          )}
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={14} aria-hidden />}
              onClick={() => onAction?.("finance.export", { month: data.month, format: "csv" })}
            >
              {t("finance.export", "Exportar")}
            </Button>
          }
        />

        {variant === "cards" ? (
          /* Grade por container: o Stat nao cabe em 4 colunas estreitas sem que
             o valor (+ variacao) atravesse a borda do cartao. */
          <div className="grid grid-cols-1 gap-3 @[520px]:grid-cols-2 @[880px]:grid-cols-4">
            <Stat
              label={t("finance.revenue", "Receita do mes")}
              value={money(data.revenueCents)}
              delta={revenueDelta(L, data.revenueCents, data.previousRevenueCents)}
              hint={revenueHint(L, data)}
              icon={<BarChart3 size={14} aria-hidden />}
            />
            <Stat
              label={t("finance.ticket", "Ticket medio")}
              value={money(data.ticketAverageCents)}
              hint={t("finance.ticketHint", "por atendimento pago")}
              icon={<Ticket size={14} aria-hidden />}
            />
            <Stat
              label={t("finance.attendance", "Taxa de comparecimento")}
              value={percent(L, data.attendanceRate)}
              hint={t("finance.attendanceHint", "{count} sessoes agendadas", {
                count: data.scheduledSessions,
              })}
              icon={<Percent size={14} aria-hidden />}
            />
            <Stat
              label={t("finance.paidSessions", "Sessoes pagas")}
              value={String(data.paidSessions)}
              delta={
                data.scheduledSessions > 0
                  ? {
                      value: t("finance.pendingSessions", "{count} a receber", {
                        count: data.scheduledSessions - data.paidSessions,
                      }),
                      direction: data.scheduledSessions - data.paidSessions > 0 ? "down" : "flat",
                      goodWhen: "down",
                    }
                  : undefined
              }
            />
          </div>
        ) : null}

        {variant === "chart" ? (
          <RevenueChart L={L} days={days} revenueCents={data.revenueCents} ticketAverageCents={data.ticketAverageCents} />
        ) : null}

        {variant === "table" ? (
          <Panel tone="outline" padding="none">
            <DataTable
              columns={dayColumns(L)}
              rows={days}
              rowKey={(row) => row.date}
              empty={
                <p className="bloco-caption p-4 text-fg-muted">
                  {t("finance.tableEmpty", "Sem lancamentos neste mes.")}
                </p>
              }
            />
          </Panel>
        ) : null}

        {byPackage.length > 0 ? (
          <Panel tone="outline" padding="none">
            <DataTable columns={packageColumns(L)} rows={byPackage} rowKey={(row) => row.name} />
          </Panel>
        ) : null}
      </div>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Grafico em CSS puro (sem libs de chart)                             */
/* ------------------------------------------------------------------ */

function RevenueChart({
  L,
  days,
  revenueCents,
  ticketAverageCents,
}: {
  L: BlocosFormat;
  days: FinanceDayEntry[];
  revenueCents: number;
  ticketAverageCents: number;
}) {
  const { t, money } = L;
  const max = days.reduce((acc, day) => Math.max(acc, day.amountCents), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Stat label={t("finance.revenue", "Receita do mes")} value={money(revenueCents)} />
        <Stat label={t("finance.ticket", "Ticket medio")} value={money(ticketAverageCents)} />
        <Stat
          label={t("finance.daysWithRevenue", "Dias com lancamento")}
          value={String(days.filter((d) => d.amountCents > 0).length)}
          hint={t("finance.daysTotal", "de {count} dias", { count: days.length })}
        />
      </div>

      <Panel tone="outline" className="flex flex-col gap-3">
        <p className="bloco-headline">{t("finance.revenueChart", "Receita por dia")}</p>

        {days.length === 0 ? (
          <p className="bloco-caption text-fg-muted">
            {t("finance.chartEmpty", "Sem dados para o grafico.")}
          </p>
        ) : (
          <>
            <div
              className="flex h-[180px] items-end gap-1.5"
              role="img"
              aria-label={t("finance.chartLabel", "Grafico de receita por dia")}
            >
              {days.map((day) => {
                const height = max > 0 ? Math.max((day.amountCents / max) * 100, 2) : 0;
                return (
                  <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                    <span className="bloco-micro tabular-nums text-fg-muted">
                      {day.amountCents > 0 ? money(day.amountCents, { showCents: false }) : ""}
                    </span>
                    <div
                      className={
                        "w-full rounded-t-[var(--r-sm)] transition-[height] duration-[var(--dur-4)] ease-[var(--ease-apple)] " +
                        (day.attended ? "bg-accent" : "bg-accent-soft")
                      }
                      style={{ height: `${height}%` }}
                      title={t("finance.dayTitle", "{day}: {amount}", {
                        day: dayLabel(day.date),
                        amount: money(day.amountCents),
                      })}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex gap-1.5">
              {days.map((day) => (
                <span key={day.date} className="bloco-micro flex-1 text-center">
                  {dayLabel(day.date)}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
              <span className="bloco-micro flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden />
                {t("finance.attendedBadge", "Compareceu")}
              </span>
              <span className="bloco-micro flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-accent-soft" aria-hidden />
                {t("finance.missedBadge", "Faltou")}
              </span>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Colunas                                                              */
/* ------------------------------------------------------------------ */

function dayColumns(L: BlocosFormat): Array<Column<FinanceDayEntry>> {
  const { t, money } = L;
  return [
    {
      key: "date",
      header: t("finance.col.day", "Dia"),
      render: (row) => <span className="tabular-nums text-fg">{dayLabel(row.date)}</span>,
    },
    {
      key: "sessions",
      header: t("finance.sessionsColumn", "Sessoes"),
      align: "right",
      render: (row) => <span className="tabular-nums">{row.sessions}</span>,
    },
    {
      key: "attendance",
      header: t("finance.attendanceColumn", "Comparecimento"),
      render: (row) => (
        <Badge tone={row.attended ? "success" : "danger"}>
          {row.attended
            ? t("finance.attendedBadge", "Compareceu")
            : t("finance.missedBadge", "Faltou")}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: t("finance.receiptColumn", "Receita"),
      align: "right",
      render: (row) => <span className="tabular-nums text-fg">{money(row.amountCents)}</span>,
    },
  ];
}

function packageColumns(L: BlocosFormat): Array<Column<FinancePackageRow>> {
  const { t, money } = L;
  return [
    {
      key: "name",
      header: t("finance.packageColumn", "Pacote"),
      render: (row) => <span className="font-medium text-fg">{row.name}</span>,
    },
    {
      key: "sessions",
      header: t("finance.sessionsColumn", "Sessoes"),
      align: "right",
      render: (row) => <span className="tabular-nums">{row.sessions}</span>,
    },
    {
      key: "amount",
      header: t("finance.receiptColumn", "Receita"),
      align: "right",
      render: (row) => <span className="tabular-nums text-fg">{money(row.amountCents)}</span>,
    },
  ];
}
