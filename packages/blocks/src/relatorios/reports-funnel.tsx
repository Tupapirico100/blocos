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
  type BadgeTone,
  type BlocosFormat,
  type Column,
} from "@blocos/ui";
import { Download, Filter, MousePointerClick, Users } from "lucide-react";
import { BlockFrame, requiresOf, rolesOf, type BlockProps } from "../shared/index.js";
import { reportsFunnelRecipe } from "./reports-funnel.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type FunnelStageId = "new" | "qualified" | "customer";
export type ReportsFunnelVariant = "funnel" | "cards" | "table";

export interface FunnelStage {
  id: FunnelStageId;
  label: string;
  /** Numero de PESSOAS (nao de cliques). */
  peopleCount: number;
}

export interface FunnelSourceRow {
  source: string;
  /** Numero de PESSOAS vindas da origem. */
  peopleCount: number;
  /** Numero de CLIQUES do anuncio (opcional). */
  clicks?: number;
}

export interface ReportsFunnelData {
  stages: FunnelStage[];
  period: { from: string; to: string };
  bySource?: FunnelSourceRow[];
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const STAGE_TONE: Record<FunnelStageId, BadgeTone> = {
  new: "info",
  qualified: "accent",
  customer: "success",
};

/** Codigo da etapa como aparece no badge. Padrao em pt-BR. */
const STAGE_LABEL: Record<FunnelStageId, string> = {
  new: "new",
  qualified: "qualified",
  customer: "customer",
};

const stageLabel = (L: BlocosFormat, s: FunnelStageId): string => L.t(`funnel.stage.${s}`, STAGE_LABEL[s]);

/**
 * Data do periodo no idioma do programa.
 *
 * O periodo e um CALENDARIO (sem hora): formatamos em UTC de proposito —
 * em America/Sao_Paulo a meia-noite UTC cai no dia anterior.
 */
function formatDay(L: BlocosFormat, iso: string): string {
  return new Intl.DateTimeFormat(L.config.locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function periodLabel(L: BlocosFormat, period: { from: string; to: string }): string {
  return L.t(
    "funnel.period",
    "{from} a {to}",
    { from: formatDay(L, period.from), to: formatDay(L, period.to) },
  );
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function ReportsFunnel(props: BlockProps<ReportsFunnelData, ReportsFunnelVariant>) {
  const {
    data,
    onAction,
    variant = "funnel",
    state = "success",
    connectors,
    onRequestConnector,
    className,
  } = props;

  const L = useBlocosLocale();
  const { t } = L;

  const stages = data.stages ?? [];
  const bySource = data.bySource ?? [];

  const effectiveState = state === "success" && stages.length === 0 ? "empty" : state;

  const first = stages[0];
  const last = stages[stages.length - 1];
  const topCount = stages.reduce((acc, stage) => Math.max(acc, stage.peopleCount), 0);
  const conversion =
    first && last && first.peopleCount > 0 ? last.peopleCount / first.peopleCount : 0;

  const totalClicks = bySource.reduce((acc, row) => acc + (row.clicks ?? 0), 0);

  return (
    <BlockFrame
      state={effectiveState}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      className={className}
        recipe={reportsFunnelRecipe}
        onAction={onAction}
        empty={
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden />}
            title={t("funnel.emptyTitle", "Funil sem etapas")}
            description={t(
              "funnel.emptyDescription",
              "As etapas do funil entram sozinhas conforme os leads passam de new para customer.",
            )}
          />
        }
      >
      <div className="flex flex-col gap-4">
        <SectionHeader
          eyebrow={t("funnel.eyebrow", "Relatorios")}
          title={t("funnel.title", "Funil de conversao")}
          description={t(
            "funnel.description",
            "Pessoas por etapa em {period}. Relatorio por origem conta PESSOAS; por anuncio conta CLIQUES.",
            { period: periodLabel(L, data.period) },
          )}
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={14} aria-hidden />}
              onClick={() =>
                onAction?.("report.export", {
                  report: "funnel",
                  from: data.period.from,
                  to: data.period.to,
                  format: "csv",
                  unit: "people",
                })
              }
            >
              {t("funnel.export", "Exportar")}
            </Button>
          }
        />

        {variant === "funnel" ? (
          <FunnelView stages={stages} topCount={topCount} L={L} />
        ) : null}

        {variant === "cards" ? (
          <div className="grid gap-3 md:grid-cols-3">
            {stages.map((stage) => (
              <Stat
                key={stage.id}
                label={stage.label}
                value={String(stage.peopleCount)}
                hint={t("funnel.hint.people", "pessoas")}
                icon={<Users size={14} aria-hidden />}
              />
            ))}
          </div>
        ) : null}

        {variant === "table" ? (
          <Panel tone="outline" padding="none">
            <DataTable columns={stageColumns(L)} rows={stages} rowKey={(row) => row.id} />
          </Panel>
        ) : null}

        <div className="grid gap-3 md:grid-cols-3">
          <Stat
            label={t("funnel.stat.top", "Pessoas no topo do funil")}
            value={String(first?.peopleCount ?? 0)}
            hint={t("funnel.stat.topHint", "etapa new")}
          />
          <Stat
            label={t("funnel.stat.conversion", "Conversao total")}
            value={`${(conversion * 100).toLocaleString(L.config.locale, { maximumFractionDigits: 1 })}%`}
            hint={t("funnel.stat.conversionHint", "new -> customer")}
          />
          <Stat
            label={t("funnel.stat.clicks", "Cliques de anuncios")}
            value={String(totalClicks)}
            hint={t("funnel.stat.clicksHint", "cliques sao cliques, nao pessoas")}
            icon={<MousePointerClick size={14} aria-hidden />}
          />
        </div>

        {bySource.length > 0 ? (
          <Panel tone="outline" padding="none">
            <div className="flex items-center gap-2 px-4 py-3">
              <Filter size={14} className="text-fg-faint" aria-hidden />
              <p className="bloco-headline">{t("funnel.source.title", "Origem")}</p>
              <span className="bloco-caption text-fg-muted">
                {t("funnel.source.note", "Atribuicao pelo primeiro toque: a origem e a do primeiro contato.")}
              </span>
            </div>
            <DataTable columns={sourceColumns(L)} rows={bySource} rowKey={(row) => row.source} />
          </Panel>
        ) : null}
      </div>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao "funnel" (barras em CSS puro)                               */
/* ------------------------------------------------------------------ */

function FunnelView({ stages, topCount, L }: { stages: FunnelStage[]; topCount: number; L: BlocosFormat }) {
  const { t } = L;
  return (
    <Panel tone="outline" className="flex flex-col gap-3">
      <p className="bloco-headline">{t("funnel.funnel.title", "Etapas do funil")}</p>

      {stages.length === 0 ? (
        <p className="bloco-caption text-fg-muted">{t("funnel.funnel.empty", "Sem etapas para exibir.")}</p>
      ) : (
        stages.map((stage) => {
          const width = topCount > 0 ? Math.max((stage.peopleCount / topCount) * 100, 4) : 0;
          return (
            <div key={stage.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="bloco-caption flex items-center gap-2 font-medium text-fg">
                  {stage.label}
                  <Badge tone={STAGE_TONE[stage.id]} size="sm">
                    {stageLabel(L, stage.id)}
                  </Badge>
                </span>
                <span className="bloco-caption tabular-nums text-fg">
                  {stage.peopleCount === 1
                    ? t("funnel.countOne", "{n} pessoa", { n: stage.peopleCount })
                    : t("funnel.countMany", "{n} pessoas", { n: stage.peopleCount })}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-[var(--r-pill)] bg-surface-active">
                <div
                  className="h-full rounded-[var(--r-pill)] bg-accent transition-[width] duration-[var(--dur-4)] ease-[var(--ease-apple)]"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })
      )}

      <p className="bloco-micro border-t border-border pt-3">
        {t("funnel.funnel.footnote", "Contagem de pessoas: um lead e uma pessoa, mesmo com varios toques.")}
      </p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Colunas                                                              */
/* ------------------------------------------------------------------ */

function stageColumns(L: BlocosFormat): Array<Column<FunnelStage>> {
  const { t } = L;
  return [
    {
      key: "stage",
      header: t("funnel.col.stage", "Etapa"),
      render: (row) => (
        <span className="flex items-center gap-2 font-medium text-fg">
          {row.label}
          <Badge tone={STAGE_TONE[row.id]} size="sm">
            {stageLabel(L, row.id)}
          </Badge>
        </span>
      ),
    },
    {
      key: "people",
      header: t("funnel.col.people", "Pessoas"),
      align: "right",
      render: (row) => <span className="tabular-nums text-fg">{row.peopleCount}</span>,
    },
  ];
}

function sourceColumns(L: BlocosFormat): Array<Column<FunnelSourceRow>> {
  const { t } = L;
  return [
    {
      key: "source",
      header: t("funnel.col.source", "Origem"),
      render: (row) => <span className="font-medium text-fg">{row.source}</span>,
    },
    {
      key: "people",
      header: t("funnel.col.people", "Pessoas"),
      align: "right",
      render: (row) => <span className="tabular-nums text-fg">{row.peopleCount}</span>,
    },
    {
      key: "clicks",
      header: t("funnel.col.clicks", "Cliques"),
      align: "right",
      render: (row) => <span className="tabular-nums text-fg-muted">{row.clicks ?? "—"}</span>,
    },
  ];
}
