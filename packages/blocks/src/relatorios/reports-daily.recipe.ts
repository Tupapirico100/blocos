import { defineAction, defineBlock } from "@blocos/core";
import { z } from "zod";

/**
 * Receita do bloco "reports-daily" (CRM-Nutricionista e CRM-HOF).
 *
 * Regra herdada: o relatorio expoe contagens, nunca conteudo de atendimento.
 * O dado chega resolvido (a tela nao busca) e o bloco devolve intencao:
 * trocar o periodo ou exportar a serie diaria.
 */

export const reportsDailyRecipe = defineBlock({
  id: "reports-daily",
  name: "Serie diaria",
  domain: "relatorios",
  summary:
    "A serie diaria do programa (por dia: leads, consultas, pagamentos) em grafico e em tabela, com filtro de periodo.",
  origins: [
    "CRM-Nutricionista: src/app/[locale]/relatorios/page.tsx",
    "CRM-Nutricionista: src/app/[locale]/relatorios/DailyChart.tsx",
    "CRM-HOF: src/app/[locale]/reports/page.tsx",
    "CRM-HOF: src/app/[locale]/reports/ReportCharts.tsx",
  ],
  ports: [
    {
      id: "reportsRepository",
      label: "Repositorio de relatorios",
      contract: "Serie diaria do programa por metrica, dentro do periodo.",
      methods: [
        "daily(from, to): DailyPoint[]",
        "dailyTotals(from, to): Record<string, number>",
      ],
      connectors: ["database"],
      mockable: true,
    },
    {
      id: "exportService",
      label: "Servico de exportacao",
      contract: "Gera o relatorio em CSV/XLSX sem dado de saude.",
      methods: ["export(report, params): Buffer"],
      connectors: ["storage"],
      mockable: true,
    },
  ],
  actions: [
    defineAction({
      id: "report.period.change",
      title: "Mudar o periodo",
      description:
        "Troca o periodo do relatorio diario. Use quando o usuario pedir outro intervalo (atalho de periodo ou intervalo proprio): o filtro e o que ele ve em primeiro.",
      input: z.object({
        preset: z.string().min(1).optional(),
        from: z.string().min(8),
        to: z.string().min(8),
      }),
      readOnly: true,
      permissions: ["owner", "nutritionist"],
      states: ["loading", "success", "empty", "error", "forbidden"],
    }),
    defineAction({
      id: "report.export",
      title: "Exportar relatorio",
      description:
        "Exporta a serie diaria do periodo. Use quando o responsavel pedir os numeros por dia; a exportacao leva contagens do periodo, nunca conteudo de atendimento.",
      input: z.object({
        report: z.string().min(1),
        from: z.string().min(8),
        to: z.string().min(8),
        format: z.enum(["csv", "xlsx", "pdf"]).optional(),
        metrics: z.array(z.string()).optional(),
      }),
      http: { method: "GET", path: "/relatorios/export" },
      permissions: ["owner"],
      connectors: ["storage"],
      states: ["success", "error", "forbidden"],
    }),
  ],
  connectors: [
    {
      id: "database",
      label: "Banco de dados",
      kind: "database",
      description: "Postgres do programa (agenda, leads e pagamentos).",
      ownerOnly: true,
    },
    {
      id: "storage",
      label: "Storage",
      kind: "storage",
      description: "Guarda o arquivo exportado para download.",
      ownerOnly: true,
    },
  ],
  rules: [
    "O relatorio expoe contagens do periodo, nunca conteudo de atendimento.",
    "Lead = pessoa; clique = toque. Um lead e uma pessoa, mesmo com varios toques.",
    "Dinheiro em centavos, sempre; a serie mostra o valor na moeda do programa.",
    "O dia e o local do programa (America/Sao_Paulo): a serie nao passa do dia de referencia.",
    "Cada metrica tem o seu proprio eixo: graficos de unidades diferentes nao dividem escala.",
    "O filtro de periodo e a URL da tela: o mesmo intervalo reproduz o mesmo numero.",
  ],
  emptyAction: { id: "report.period.change", label: "Escolher periodo" },
  defaultVariant: "chart",
  variants: [
    {
      id: "chart",
      label: "Grafico",
      intent: "Ler a tendencia de uma metrica por dia no periodo.",
      tradeoff: "Cada metrica tem seu proprio eixo: o grafico mostra uma por vez.",
    },
    {
      id: "table",
      label: "Tabela",
      intent: "Conferir todas as metricas de cada dia do periodo.",
      tradeoff: "Exige leitura ativa para ver a tendencia.",
    },
  ],
  states: ["loading", "success", "empty", "error", "forbidden"],
});
