import type { MetaConversionData } from "./meta-conversion.js";
import type { ReportsDailyData } from "./reports-daily.js";
import type { ReportsFunnelData } from "./reports-funnel.js";

/**
 * Dados ficticios do dominio "relatorios" para o catalogo.
 * O funil conta PESSOAS; os cliques aparecem separados. Nenhum dado real de paciente.
 */

export const reportsFunnelMock: ReportsFunnelData = {
  stages: [
    { id: "new", label: "Novo lead", peopleCount: 428 },
    { id: "qualified", label: "Qualificado", peopleCount: 186 },
    { id: "customer", label: "Cliente", peopleCount: 71 },
  ],
  period: { from: "2024-03-01", to: "2024-03-31" },
  bySource: [
    { source: "Instagram", peopleCount: 152, clicks: 1340 },
    { source: "Google Ads", peopleCount: 118, clicks: 2210 },
    { source: "Indicacao", peopleCount: 96, clicks: 0 },
    { source: "WhatsApp", peopleCount: 41, clicks: 0 },
    { source: "Site", peopleCount: 21, clicks: 460 },
  ],
};

/**
 * Serie diaria do programa: consultas marcadas, atendidas, leads novos e
 * pagamentos (em centavos). Cada metrica tem o seu tom; o grafico mostra uma
 * metrica por vez porque as unidades nao dividem escala.
 */
export const reportsDailyMock: ReportsDailyData = {
  metrics: [
    { id: "consultas", label: "Consultas", tone: "accent", format: "number" },
    { id: "atendidas", label: "Atendidas", tone: "success", format: "number" },
    { id: "leads", label: "Leads novos", tone: "info", format: "number" },
    { id: "pagamentos", label: "Pagamentos", tone: "warn", format: "currency" },
  ],
  points: [
    { day: "2024-03-01", values: { consultas: 9, atendidas: 8, leads: 5, pagamentos: 204000 } },
    { day: "2024-03-02", values: { consultas: 5, atendidas: 4, leads: 1, pagamentos: 176000 } },
    { day: "2024-03-03", values: { consultas: 5, atendidas: 4, leads: 1, pagamentos: 96000 } },
    { day: "2024-03-04", values: { consultas: 10, atendidas: 8, leads: 3, pagamentos: 224000 } },
    { day: "2024-03-05", values: { consultas: 13, atendidas: 11, leads: 5, pagamentos: 76000 } },
    { day: "2024-03-06", values: { consultas: 10, atendidas: 9, leads: 4, pagamentos: 300000 } },
    { day: "2024-03-07", values: { consultas: 11, atendidas: 9, leads: 6, pagamentos: 252000 } },
    { day: "2024-03-08", values: { consultas: 12, atendidas: 10, leads: 5, pagamentos: 272000 } },
    { day: "2024-03-09", values: { consultas: 4, atendidas: 3, leads: 1, pagamentos: 48000 } },
    { day: "2024-03-10", values: { consultas: 4, atendidas: 3, leads: 2, pagamentos: 176000 } },
    { day: "2024-03-11", values: { consultas: 10, atendidas: 9, leads: 4, pagamentos: 380000 } },
    { day: "2024-03-12", values: { consultas: 9, atendidas: 8, leads: 5, pagamentos: 204000 } },
    { day: "2024-03-13", values: { consultas: 13, atendidas: 11, leads: 3, pagamentos: 204000 } },
    { day: "2024-03-14", values: { consultas: 11, atendidas: 9, leads: 2, pagamentos: 448000 } },
    { day: "2024-03-15", values: { consultas: 10, atendidas: 8, leads: 5, pagamentos: 272000 } },
    { day: "2024-03-16", values: { consultas: 6, atendidas: 5, leads: 1, pagamentos: 48000 } },
    { day: "2024-03-17", values: { consultas: 4, atendidas: 3, leads: 2, pagamentos: 176000 } },
    { day: "2024-03-18", values: { consultas: 11, atendidas: 10, leads: 3, pagamentos: 96000 } },
    { day: "2024-03-19", values: { consultas: 13, atendidas: 10, leads: 5, pagamentos: 192000 } },
    { day: "2024-03-20", values: { consultas: 11, atendidas: 9, leads: 2, pagamentos: 124000 } },
    { day: "2024-03-21", values: { consultas: 13, atendidas: 11, leads: 5, pagamentos: 124000 } },
    { day: "2024-03-22", values: { consultas: 9, atendidas: 8, leads: 6, pagamentos: 172000 } },
    { day: "2024-03-23", values: { consultas: 6, atendidas: 5, leads: 1, pagamentos: 96000 } },
    { day: "2024-03-24", values: { consultas: 4, atendidas: 3, leads: 2, pagamentos: 48000 } },
    { day: "2024-03-25", values: { consultas: 12, atendidas: 10, leads: 5, pagamentos: 152000 } },
    { day: "2024-03-26", values: { consultas: 11, atendidas: 9, leads: 5, pagamentos: 76000 } },
    { day: "2024-03-27", values: { consultas: 9, atendidas: 8, leads: 2, pagamentos: 528000 } },
    { day: "2024-03-28", values: { consultas: 10, atendidas: 9, leads: 3, pagamentos: 76000 } },
    { day: "2024-03-29", values: { consultas: 13, atendidas: 12, leads: 3, pagamentos: 320000 } },
    { day: "2024-03-30", values: { consultas: 6, atendidas: 5, leads: 2, pagamentos: 28000 } },
    { day: "2024-03-31", values: { consultas: 5, atendidas: 4, leads: 2, pagamentos: 176000 } },
  ],
  period: { from: "2024-03-01", to: "2024-03-31" },
  periodOptions: [
    { id: "7d", label: "7 dias", from: "2024-03-25", to: "2024-03-31" },
    { id: "30d", label: "30 dias", from: "2024-03-02", to: "2024-03-31" },
    { id: "mes", label: "Este mes", from: "2024-03-01", to: "2024-03-31" },
    { id: "mes-passado", label: "Mes passado", from: "2024-02-01", to: "2024-02-29" },
  ],
  totals: { consultas: 279, atendidas: 235, leads: 101, pagamentos: 5764000 },
  today: "2024-03-31",
};

export const metaEvents = [
  {
    id: "evt-9001",
    event: "Lead",
    dedupKey: "a7f3c1e2b9d04816",
    stage: "new" as const,
    source: "Instagram",
    occurredAt: "2024-03-12T10:44:00-03:00",
    status: "enviado" as const,
    valueCents: 28000,
    attempts: 1,
  },
  {
    id: "evt-9002",
    event: "Contato",
    dedupKey: "c04b77e51a2f4d93",
    stage: "new" as const,
    source: "Google Ads",
    occurredAt: "2024-03-12T11:05:00-03:00",
    status: "enviado" as const,
    attempts: 1,
  },
  {
    id: "evt-9003",
    event: "Lead",
    dedupKey: "e58d0c9b77a14e2f",
    stage: "qualified" as const,
    source: "Indicacao",
    occurredAt: "2024-03-12T13:20:00-03:00",
    status: "pendente" as const,
    valueCents: 96000,
    attempts: 0,
  },
  {
    id: "evt-9004",
    event: "Compra",
    dedupKey: "91fa2c8d4e6b03a7",
    stage: "customer" as const,
    source: "WhatsApp",
    occurredAt: "2024-03-12T14:02:00-03:00",
    status: "erro" as const,
    valueCents: 176000,
    attempts: 3,
  },
  {
    id: "evt-9005",
    event: "Lead",
    dedupKey: "3c8e5d21ba97f406",
    stage: "new" as const,
    source: "Site",
    occurredAt: "2024-03-13T08:35:00-03:00",
    status: "pendente" as const,
    attempts: 0,
  },
  {
    id: "evt-9006",
    event: "Contato",
    dedupKey: "b62d9047fc1a83e5",
    stage: "qualified" as const,
    source: "Instagram",
    occurredAt: "2024-03-13T09:12:00-03:00",
    status: "enviado" as const,
    attempts: 1,
  },
];

export const metaConversionMock: MetaConversionData = {
  events: metaEvents,
  period: { from: "2024-03-01", to: "2024-03-31" },
};

export const relatoriosMocks = {
  "reports-funnel": reportsFunnelMock,
  "reports-daily": reportsDailyMock,
  "meta-conversion": metaConversionMock,
};
