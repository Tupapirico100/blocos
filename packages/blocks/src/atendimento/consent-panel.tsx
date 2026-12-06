import * as React from "react";
import { motion } from "motion/react";
import { FileCheck2, History, ScrollText, ShieldCheck, ShieldX } from "lucide-react";
import { Badge, Button, DataTable, Field, Panel, Select, Skeleton, useBlocosLocale } from "@blocos/ui";
import type { BadgeTone, BlocosFormat, Column } from "@blocos/ui";
import { BlockFrame } from "../shared/index.js";
import type { BlockProps } from "../shared/index.js";
import { consentPanelRecipe } from "./consent-panel.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

/** Tratamento (art. 11) e marketing (art. 7) sao consents separados. */
export type ConsentKind = "tratamento" | "marketing";

export type ConsentChannel = "whatsapp" | "presencial" | "papel" | "email";

export interface ConsentRecord {
  id: string;
  patientId: string;
  patientName: string;
  kind: ConsentKind;
  channel: ConsentChannel;
  /** Instante da concessao (ISO). */
  grantedAt: string;
  /** Versao do texto que foi aceito — o registro guarda um snapshot. */
  textVersion: string;
  /** Snapshot do texto aceito no momento da concessao. */
  textSnapshot: string;
  /** Preenchido quando o consentimento foi revogado. */
  revokedAt?: string;
}

export interface ConsentPanelData {
  consents: ConsentRecord[];
  /** Versao vigente do texto do consultorio, por tipo de consentimento. */
  currentTextVersions?: Partial<Record<ConsentKind, string>>;
  patient?: { id: string; name: string };
}

const KIND_KEY: Record<ConsentKind, string> = {
  tratamento: "consent.kindTreatment",
  marketing: "consent.kindMarketing",
};

const KIND_LABEL: Record<ConsentKind, string> = {
  tratamento: "Tratamento de dados",
  marketing: "Marketing",
};

const kindLabel = (L: BlocosFormat, kind: ConsentKind): string =>
  L.t(KIND_KEY[kind], KIND_LABEL[kind]);

const KIND_TONE: Record<ConsentKind, BadgeTone> = {
  tratamento: "accent",
  marketing: "info",
};

const CHANNEL_KEY: Record<ConsentChannel, string> = {
  whatsapp: "consent.channelWhatsapp",
  presencial: "consent.channelPresencial",
  papel: "consent.channelPapel",
  email: "consent.channelEmail",
};

const CHANNEL_LABEL: Record<ConsentChannel, string> = {
  whatsapp: "WhatsApp",
  presencial: "Presencial",
  papel: "Assinado em papel",
  email: "E-mail",
};

const channelLabel = (L: BlocosFormat, channel: ConsentChannel): string =>
  L.t(CHANNEL_KEY[channel], CHANNEL_LABEL[channel]);

function isVigente(record: ConsentRecord): boolean {
  return !record.revokedAt;
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function ConsentPanel(props: BlockProps<ConsentPanelData, "cards" | "timeline" | "table">) {
  const { data, onAction, variant = "cards", state = "success", className, connectors, onRequestConnector } = props;
  const L = useBlocosLocale();
  const { t } = L;

  const patient = data.patient ?? {
    id: data.consents[0]?.patientId ?? "",
    name: data.consents[0]?.patientName ?? t("consent.defaultPatient", "Paciente"),
  };

  const grant = (kind: ConsentKind, channel: ConsentChannel) => {
    const version =
      data.currentTextVersions?.[kind] ??
      data.consents.find((record) => record.kind === kind)?.textVersion ??
      "";
    void onAction?.("consent.grant", {
      patientId: patient.id,
      kind,
      textVersion: version,
      channel,
    });
  };

  return (
    <BlockFrame
      state={state}
      className={className}
      loading={
        <div className="grid gap-4 lg:grid-cols-2"
      >
          {[0, 1].map((card) => (
            <div key={card} className="flex flex-col gap-3 rounded-[var(--r-lg)] border border-border p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-48" />
            </div>
          ))}
        </div>
      }
      empty={
        <div className="rounded-[var(--r-lg)] border border-dashed border-border p-6 text-center">
          <p className="bloco-headline">{t("consent.emptyTitle", "Nenhum consentimento registrado")}</p>
          <p className="bloco-callout mt-1 text-fg-muted">
            {t(
              "consent.emptyBody",
              "Registre a concessao de tratamento ou marketing com o texto vigente do consultorio.",
            )}
          </p>
        </div>
      }
        recipe={consentPanelRecipe}
        
        connectors={connectors}
        onRequestConnector={onRequestConnector}
        onAction={onAction}
      >
      <div className="flex flex-col gap-4">
        <div className="rounded-[var(--r-md)] border border-warn/25 bg-warn-soft px-4 py-3">
          <p className="bloco-headline flex items-center gap-2 text-warn">
            <ScrollText size={15} aria-hidden /> {t("consent.currentTextTitle", "Texto vigente do consultorio")}
          </p>
          <p className="bloco-caption mt-1 text-fg-secondary">
            {t(
              "consent.currentTextBody",
              "O consentimento guarda um snapshot do texto aceito. Registre apenas com o texto vigente — tratamento e marketing sao separados e o de tratamento nao substitui o de marketing.",
            )}
          </p>
        </div>

        {variant === "table" ? (
          <ConsentTable consents={data.consents} L={L} />
        ) : variant === "timeline" ? (
          <ConsentTimeline consents={data.consents} L={L} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <ConsentCard
              kind="tratamento"
              patientName={patient.name}
              records={data.consents.filter((record) => record.kind === "tratamento")}
              currentVersion={data.currentTextVersions?.tratamento}
              onGrant={(channel) => grant("tratamento", channel)}
              L={L}
            />
            <ConsentCard
              kind="marketing"
              patientName={patient.name}
              records={data.consents.filter((record) => record.kind === "marketing")}
              currentVersion={data.currentTextVersions?.marketing}
              onGrant={(channel) => grant("marketing", channel)}
              L={L}
            />
          </div>
        )}
      </div>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: cartoes independentes                                      */
/* ------------------------------------------------------------------ */

function ConsentCard({
  kind,
  patientName,
  records,
  currentVersion,
  onGrant,
  L,
}: {
  kind: ConsentKind;
  /** Nome do paciente: entra no nome acessivel do botao de concessao. */
  patientName: string;
  records: ConsentRecord[];
  currentVersion?: string;
  onGrant: (channel: ConsentChannel) => void;
  L: BlocosFormat;
}) {
  const { t } = L;
  const [channel, setChannel] = React.useState<ConsentChannel>("presencial");
  const latest = [...records].sort((a, b) => b.grantedAt.localeCompare(a.grantedAt))[0];
  const vigente = latest ? isVigente(latest) : false;
  const outdated = Boolean(latest && currentVersion && latest.textVersion !== currentVersion);

  return (
    <Panel tone="solid" padding="md" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="bloco-title3">{kindLabel(L, kind)}</h2>
          <p className="bloco-caption mt-0.5 text-fg-muted">
            {kind === "tratamento"
              ? t("consent.lawTreatment", "Art. 11 — dados de saude")
              : t("consent.lawMarketing", "Art. 7 — comunicacoes de marketing")}
          </p>
        </div>
        {latest ? (
          <Badge tone={vigente ? "success" : "danger"} icon={vigente ? <ShieldCheck size={11} aria-hidden /> : <ShieldX size={11} aria-hidden />}>
            {vigente ? t("consent.vigente", "Vigente") : t("consent.revogado", "Revogado")}
          </Badge>
        ) : (
          <Badge tone="warn" icon={<ShieldX size={11} aria-hidden />}>
            {t("consent.ausente", "Ausente")}
          </Badge>
        )}
      </div>

      {latest ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="bloco-micro break-words">{t("consent.grantedAt", "Concedido em")}</dt>
            <dd className="bloco-body mt-0.5 break-words text-fg">{L.dateTime(latest.grantedAt)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="bloco-micro break-words">{t("consent.channel", "Canal")}</dt>
            <dd className="bloco-body mt-0.5 break-words text-fg">{channelLabel(L, latest.channel)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="bloco-micro break-words">{t("consent.textVersion", "Versao do texto aceito")}</dt>
            <dd className="bloco-body mt-0.5 break-words text-fg">
              {latest.textVersion}
              {currentVersion ? (
                <span className="bloco-caption ml-1.5 break-words text-fg-muted">
                  {t("consent.currentVersion", "(vigente: {version})", { version: currentVersion })}
                </span>
              ) : null}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="bloco-micro break-words">{t("consent.patient", "Paciente")}</dt>
            <dd className="bloco-body mt-0.5 break-words text-fg">{latest.patientName}</dd>
          </div>
        </dl>
      ) : (
        <p className="bloco-callout text-fg-muted">
          {t("consent.noGrant", "Nenhuma concessao registrada para este tipo de consentimento.")}
        </p>
      )}

      {latest ? (
        <figure className="rounded-[var(--r-md)] border border-border bg-surface/60 p-3">
          <figcaption className="bloco-micro mb-1 text-fg-faint">
            {t("consent.snapshot", "Snapshot do texto aceito ({version})", { version: latest.textVersion })}
          </figcaption>
          <blockquote className="bloco-caption break-words text-fg-secondary">{latest.textSnapshot}</blockquote>
        </figure>
      ) : null}

      {outdated ? (
        <p className="bloco-caption rounded-[var(--r-md)] border border-warn/25 bg-warn-soft px-3 py-2 text-warn">
          {t(
            "consent.outdated",
            "O texto aceito ({accepted}) nao e a versao vigente ({current}). Solicite nova concessao.",
            { accepted: latest?.textVersion ?? "", current: currentVersion ?? "" },
          )}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-end gap-2">
        <Field label={t("consent.grantChannel", "Canal da concessao")} className="w-48">
          <Select
            value={channel}
            onChange={(event) => setChannel(event.target.value as ConsentChannel)}
            aria-label={t("consent.grantChannelAria", "Canal da concessao de {kind}", {
              kind:
                kind === "tratamento"
                  ? t("consent.kindTreatmentLower", "tratamento de dados")
                  : t("consent.kindMarketingLower", "marketing"),
            })}
          >
            {(Object.keys(CHANNEL_LABEL) as ConsentChannel[]).map((value) => (
              <option key={value} value={value}>
                {channelLabel(L, value)}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          variant="secondary"
          size="sm"
          className="min-h-8"
          icon={<FileCheck2 size={14} aria-hidden />}
          /* Ha dois botoes "Registrar consentimento" na tela: o nome
             acessivel diz de que consentimento e de quem e. */
          aria-label={t(
            "consent.grantAria",
            "Registrar consentimento de {kind} de {patient}",
            {
              kind:
                kind === "tratamento"
                  ? t("consent.kindTreatmentShort", "tratamento")
                  : t("consent.kindMarketingShort", "marketing"),
              patient: patientName,
            },
          )}
          onClick={() => onGrant(channel)}
        >
          {t("consent.grantButton", "Registrar consentimento")}
        </Button>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: timeline de concessoes                                     */
/* ------------------------------------------------------------------ */

function ConsentTimeline({ consents, L }: { consents: ConsentRecord[]; L: BlocosFormat }) {
  const { t } = L;
  const ordered = [...consents].sort((a, b) => b.grantedAt.localeCompare(a.grantedAt));

  return (
    <Panel tone="solid" padding="md">
      <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
        {ordered.map((record) => (
          <motion.li
            key={record.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
            className="relative"
          >
            <span className="absolute -left-[26px] top-1 flex h-4 w-4 items-center justify-center rounded-full border border-border bg-surface-strong text-fg-muted">
              <History size={10} aria-hidden />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={KIND_TONE[record.kind]}>{kindLabel(L, record.kind)}</Badge>
              <Badge tone={isVigente(record) ? "success" : "danger"}>
                {isVigente(record) ? t("consent.vigente", "Vigente") : t("consent.revogado", "Revogado")}
              </Badge>
              <span className="bloco-caption break-words text-fg-muted">
                {record.patientName} · {channelLabel(L, record.channel)}
              </span>
            </div>
            <p className="bloco-body mt-1 text-fg">{L.dateTime(record.grantedAt)}</p>
            <p className="bloco-micro mt-0.5 text-fg-faint">
              {t("consent.acceptedText", "Texto aceito: {version}", { version: record.textVersion })}
              {record.revokedAt
                ? ` · ${t("consent.revokedAt", "revogado em {date}", { date: L.date(record.revokedAt) })}`
                : ""}
            </p>
            <p className="bloco-caption mt-1.5 break-words text-fg-secondary">{record.textSnapshot}</p>
          </motion.li>
        ))}
      </ol>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: tabela                                                     */
/* ------------------------------------------------------------------ */

function ConsentTable({ consents, L }: { consents: ConsentRecord[]; L: BlocosFormat }) {
  const { t } = L;
  const columns: Array<Column<ConsentRecord>> = [
    {
      key: "kind",
      header: t("consent.colConsent", "Consentimento"),
      width: "180px",
      render: (record) => (
        <Badge tone={KIND_TONE[record.kind]}>{kindLabel(L, record.kind)}</Badge>
      ),
    },
    {
      key: "patient",
      header: t("consent.colPatient", "Paciente"),
      render: (record) => <span className="text-fg">{record.patientName}</span>,
    },
    {
      key: "channel",
      header: t("consent.colChannel", "Canal"),
      width: "150px",
      render: (record) => channelLabel(L, record.channel),
    },
    {
      key: "grantedAt",
      header: t("consent.colDate", "Data"),
      width: "150px",
      render: (record) => L.dateTime(record.grantedAt),
    },
    {
      key: "version",
      header: t("consent.colVersion", "Versao do texto"),
      width: "130px",
      render: (record) => <span className="bloco-mono bloco-label">{record.textVersion}</span>,
    },
    {
      key: "status",
      header: t("consent.colStatus", "Situacao"),
      align: "right",
      width: "120px",
      render: (record) => (
        <Badge tone={isVigente(record) ? "success" : "danger"}>
          {isVigente(record) ? t("consent.vigente", "Vigente") : t("consent.revogado", "Revogado")}
        </Badge>
      ),
    },
  ];

  return (
    <Panel tone="solid" padding="none">
      <DataTable
        columns={columns}
        rows={consents}
        rowKey={(record) => record.id}
        empty={
          <p className="bloco-callout px-4 py-6 text-center text-fg-muted">
            {t("consent.empty", "Nenhum consentimento registrado.")}
          </p>
        }
      />
    </Panel>
  );
}
