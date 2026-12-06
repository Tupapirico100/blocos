import * as React from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  Globe,
  KeyRound,
  Link2,
  MessageCircle,
  Plug,
  Send,
  ShieldAlert,
  Instagram,
} from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Field,
  Input,
  Panel,
  SectionHeader,
  Switch,
  TabPanel,
  Tabs,
  cn,
  useBlocosLocale,
} from "@blocos/ui";
import { BlockFrame, requiresOf, rolesOf, type BlockProps } from "../shared/index.js";
import { officeSettingsRecipe } from "./office-settings.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type OfficeSettingsVariant = "sections" | "tabs" | "cards";
export type OfficeChannelId = "whatsapp" | "instagram";
export type OfficeWhatsAppProvider = "cloud_api" | "baileys" | "evolution" | "non_official";

export interface OfficeChannel {
  id: OfficeChannelId;
  label: string;
  connected: boolean;
  /** Provedor usado no canal. */
  provider?: string;
  /** Numero E.164 (WhatsApp) ou identificador da conta (Instagram). */
  identifier?: string;
  connectedAt?: string;
}

export interface OfficeRiskAcceptance {
  /** Versao do texto de risco que foi aceita. */
  version: string;
  /** Quem aceitou o risco. */
  acceptedBy: string;
  /** Quando o risco foi aceito. */
  acceptedAt: string;
}

export interface OfficeScheduleDay {
  /** Dia da semana em pt-BR. */
  day: string;
  enabled: boolean;
  /** Horario no formato "HH:MM" (America/Sao_Paulo). */
  start: string;
  end: string;
}

export interface OfficeWebhook {
  /** URL publica HTTPS de destino. */
  url: string;
  active: boolean;
  /** Nome da variavel de ambiente que guarda o segredo (o segredo nunca e exposto). */
  secretRef: string;
  lastDeliveryAt?: string;
}

export interface OfficeSettingsData {
  office: { id: string; name: string };
  channels: OfficeChannel[];
  /** Provedor de WhatsApp em uso pelo consultorio. */
  whatsapp: {
    provider: OfficeWhatsAppProvider;
    providerLabel: string;
    /** Provedor oficial da Meta? */
    official: boolean;
  };
  /** Versao vigente do texto de risco do provedor nao-oficial. */
  riskVersion: string;
  /** Aceite de risco registrado (ausente enquanto nao for aceito). */
  riskAcceptance?: OfficeRiskAcceptance;
  /** Horario de atendimento. */
  schedule: {
    timezone: string;
    hours: OfficeScheduleDay[];
  };
  /** Webhook de saida configurado. */
  webhook?: OfficeWebhook;
  notice?: string;
}

const MOTION = { duration: 0.24, ease: [0.32, 0.72, 0, 1] } as const;

const CHANNEL_ICON: Record<OfficeChannelId, React.ReactNode> = {
  whatsapp: <MessageCircle className="h-4 w-4" aria-hidden />,
  instagram: <Instagram className="h-4 w-4" aria-hidden />,
};

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function OfficeSettings(props: BlockProps<OfficeSettingsData, OfficeSettingsVariant>) {
  const { data, onAction, variant = "sections", state, connectors, onRequestConnector } = props;

  const L = useBlocosLocale();
  const { t } = L;

  const [tab, setTab] = React.useState("canais");
  const [hours, setHours] = React.useState<OfficeScheduleDay[]>(data.schedule.hours);
  const [webhookUrl, setWebhookUrl] = React.useState(data.webhook?.url ?? "");
  const [webhookActive, setWebhookActive] = React.useState(data.webhook?.active ?? false);

  const needsRiskAcceptance = !data.whatsapp.official && !data.riskAcceptance;
  const riskIsOutdated = data.riskAcceptance
    ? data.riskAcceptance.version !== data.riskVersion
    : false;

  const handleConnect = (channel: OfficeChannel) => {
    void onAction?.("office.settings.channel.connect", { channel: channel.id });
  };

  const handleDisconnect = (channel: OfficeChannel) => {
    void onAction?.("office.settings.channel.disconnect", { channel: channel.id });
  };

  const handleAcceptRisk = () => {
    void onAction?.("office.settings.risk.accept", { version: data.riskVersion });
  };

  const handleSaveSchedule = () => {
    void onAction?.("office.settings.schedule.save", {
      timezone: data.schedule.timezone,
      hours,
    });
  };

  const handleSaveWebhook = () => {
    void onAction?.("office.settings.webhook.save", {
      url: webhookUrl.trim(),
      active: webhookActive,
    });
  };

  const handleTestWebhook = () => {
    void onAction?.("office.settings.webhook.test", { url: webhookUrl.trim() });
  };

  /* ---- Secao: canais conectados ---- */

  const channelsSection = (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={t("officeSettings.channels.title", "Canais conectados")}
        description={t(
          "officeSettings.channels.description",
          "Por onde o consultorio conversa com os pacientes.",
        )}
      />
      <div className="@container grid gap-3 @[420px]:grid-cols-2">
        {data.channels.map((channel) => (
          <Panel key={channel.id} tone="glass" padding="md" className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--r-md)] bg-accent-soft text-accent-ink">
                  {CHANNEL_ICON[channel.id]}
                </span>
                <div className="min-w-0">
                  <p className="bloco-headline">{channel.label}</p>
                  <p className="bloco-caption truncate text-fg-muted">
                    {channel.identifier ?? t("officeSettings.channel.noIdentifier", "sem numero configurado")}
                  </p>
                </div>
              </div>
              <Badge tone={channel.connected ? "success" : "neutral"}>
                {channel.connected
                  ? t("officeSettings.channel.connected", "Conectado")
                  : t("officeSettings.channel.notConnected", "Nao conectado")}
              </Badge>
            </div>

            {channel.connected ? (
              <>
                <p className="bloco-caption break-words text-fg-muted">
                  {t("officeSettings.channel.provider", "Provedor: {provider}", {
                    provider: channel.provider ?? "—",
                  })}
                  {channel.connectedAt
                    ? ` · ${t("officeSettings.channel.since", "desde {date}", {
                        date: L.dateTime(channel.connectedAt),
                      })}`
                    : ""}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Plug className="h-3.5 w-3.5" aria-hidden />}
                  onClick={() => handleDisconnect(channel)}
                >
                  {t("officeSettings.channel.disconnect", "Desconectar")}
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                icon={<Plug className="h-3.5 w-3.5" aria-hidden />}
                onClick={() => handleConnect(channel)}
              >
                {t("officeSettings.channel.connect", "Conectar")}
              </Button>
            )}
          </Panel>
        ))}
      </div>
    </div>
  );

  /* ---- Secao: provedor de WhatsApp ---- */

  const whatsappSection = (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={t("officeSettings.whatsapp.title", "Provedor de WhatsApp")}
        description={t(
          "officeSettings.whatsapp.description",
          "Qual provedor responde pelas mensagens do consultorio.",
        )}
      />
      <Panel tone="glass" padding="md" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="bloco-headline">{data.whatsapp.providerLabel}</p>
            <p className="bloco-caption text-fg-muted">
              {t("officeSettings.whatsapp.providerKind", "Provedor {kind}", {
                kind: data.whatsapp.official
                  ? t("officeSettings.whatsapp.kind.official", "oficial (Cloud API)")
                  : t("officeSettings.whatsapp.kind.unofficial", "nao oficial"),
              })}
            </p>
          </div>
          <Badge tone={data.whatsapp.official ? "success" : "warn"}>
            {data.whatsapp.official
              ? t("officeSettings.whatsapp.badge.official", "Provedor oficial")
              : t("officeSettings.whatsapp.badge.unofficial", "Provedor nao oficial")}
          </Badge>
        </div>

        {data.whatsapp.official ? null : (
          <Callout tone="warn" icon={<ShieldAlert className="h-4 w-4" aria-hidden />}>
            {t(
              "officeSettings.whatsapp.riskWarning",
              "Provedores nao oficiais podem quebrar sem aviso e dependem de um intermediario com o numero do consultorio. O texto de risco vigente e a versao",
            )}{" "}
            <span className="bloco-mono">{data.riskVersion}</span>.
          </Callout>
        )}

        {data.riskAcceptance ? (
          <div className="rounded-[var(--r-md)] border border-border bg-surface-strong/40 p-3">
            <p className="bloco-micro text-fg-muted">{t("officeSettings.whatsapp.riskAccepted", "Risco aceito")}</p>
            <dl className="mt-2 grid gap-2 sm:grid-cols-3">
              <div>
                <dt className="bloco-micro break-words text-fg-muted">
                  {t("officeSettings.whatsapp.riskVersionLabel", "Versao do texto")}
                </dt>
                <dd className="bloco-callout break-words text-fg">{data.riskAcceptance.version}</dd>
              </div>
              <div>
                <dt className="bloco-micro break-words text-fg-muted">
                  {t("officeSettings.whatsapp.riskAcceptedBy", "Aceito por")}
                </dt>
                <dd className="bloco-callout break-words text-fg">{data.riskAcceptance.acceptedBy}</dd>
              </div>
              <div>
                <dt className="bloco-micro break-words text-fg-muted">
                  {t("officeSettings.whatsapp.riskAcceptedAt", "Em")}
                </dt>
                <dd className="bloco-callout break-words text-fg">{L.dateTime(data.riskAcceptance.acceptedAt)}</dd>
              </div>
            </dl>
            {riskIsOutdated ? (
              <Callout
                tone="warn"
                className="mt-3"
                title={t("officeSettings.whatsapp.riskOutdatedTitle", "Texto de risco atualizado")}
              >
                {t(
                  "officeSettings.whatsapp.riskOutdatedBody",
                  "A versao vigente e {version}. Confirme novamente para registrar a nova versao.",
                  { version: data.riskVersion },
                )}
              </Callout>
            ) : null}
          </div>
        ) : null}

        {needsRiskAcceptance || riskIsOutdated ? (
          <Button
            variant="secondary"
            icon={<AlertTriangle className="h-4 w-4" aria-hidden />}
            onClick={handleAcceptRisk}
            className="h-auto min-h-[var(--btn-h-sm)] max-w-full whitespace-normal py-2 text-left"
          >
            {riskIsOutdated
              ? t("officeSettings.whatsapp.acceptVersion", "Aceitar a versao {version}", {
                  version: data.riskVersion,
                })
              : t("officeSettings.whatsapp.acceptRisk", "Aceitar o risco")}
          </Button>
        ) : null}
      </Panel>
    </div>
  );

  /* ---- Secao: horario de atendimento ---- */

  const scheduleSection = (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={t("officeSettings.schedule.title", "Horario de atendimento")}
        description={t(
          "officeSettings.schedule.description",
          "Janela em que o agente aceita novas conversas.",
        )}
        actions={
          <Badge tone="outline" icon={<Globe className="h-3 w-3" aria-hidden />}>
            {data.schedule.timezone}
          </Badge>
        }
      />
      <Panel tone="glass" padding="md" className="flex flex-col gap-3">
        <ul className="flex flex-col gap-2">
          {hours.map((day, index) => (
            <li
              key={day.day}
              className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[var(--r-md)] border border-border bg-surface/60 px-3 py-2.5"
            >
              <Switch
                checked={day.enabled}
                onCheckedChange={(checked) =>
                  setHours((current) =>
                    current.map((item, i) => (i === index ? { ...item, enabled: checked } : item)),
                  )
                }
                label={day.day}
              />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Input
                  aria-label={t("officeSettings.schedule.start", "Inicio de {day}", { day: day.day })}
                  type="time"
                  value={day.start}
                  disabled={!day.enabled}
                  onChange={(event) =>
                    setHours((current) =>
                      current.map((item, i) =>
                        i === index ? { ...item, start: event.target.value } : item,
                      ),
                    )
                  }
                  className="w-28"
                />
                <span className="bloco-caption text-fg-faint">
                  {t("officeSettings.schedule.until", "ate")}
                </span>
                <Input
                  aria-label={t("officeSettings.schedule.end", "Fim de {day}", { day: day.day })}
                  type="time"
                  value={day.end}
                  disabled={!day.enabled}
                  onChange={(event) =>
                    setHours((current) =>
                      current.map((item, i) => (i === index ? { ...item, end: event.target.value } : item)),
                    )
                  }
                  className="w-28"
                />
              </div>
            </li>
          ))}
        </ul>
        <Button
          variant="secondary"
          icon={<CalendarClock className="h-4 w-4" aria-hidden />}
          onClick={handleSaveSchedule}
        >
          {t("officeSettings.schedule.save", "Salvar horario")}
        </Button>
      </Panel>
    </div>
  );

  /* ---- Secao: webhook de saida ---- */

  const webhookSection = (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={t("officeSettings.webhook.title", "Webhook de saida")}
        description={t(
          "officeSettings.webhook.description",
          "Eventos enviados para um sistema externo apos a conversa.",
        )}
      />
      <Panel tone="glass" padding="md" className="flex flex-col gap-3">
        <Field
          label={t("officeSettings.webhook.urlLabel", "URL de destino")}
          htmlFor="office-webhook-url"
          hint={t("officeSettings.webhook.urlHint", "Somente HTTPS com IP publico.")}
        >
          <Input
            id="office-webhook-url"
            type="url"
            inputMode="url"
            placeholder={t(
              "officeSettings.webhook.urlPlaceholder",
              "https://app.exemplo.com.br/hooks/aurora",
            )}
            value={webhookUrl}
            onChange={(event) => setWebhookUrl(event.target.value)}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-4">
          <Switch
            checked={webhookActive}
            onCheckedChange={setWebhookActive}
            label={t("officeSettings.webhook.active", "Webhook ativo")}
            description={t(
              "officeSettings.webhook.activeDescription",
              "Desligado, os eventos sao descartados.",
            )}
          />
        </div>

        {data.webhook ? (
          <div className="rounded-[var(--r-md)] border border-border bg-surface-strong/40 p-3">
            <p className="bloco-micro text-fg-muted">{t("officeSettings.webhook.secret", "Segredo")}</p>
            <p className="bloco-callout mt-1 flex items-center gap-2 text-fg">
              <KeyRound className="h-3.5 w-3.5 text-fg-muted" aria-hidden />
              <span className="bloco-mono">{data.webhook.secretRef}</span>
            </p>
            <p className="bloco-micro mt-1 text-fg-faint">
              {t(
                "officeSettings.webhook.secretNote",
                "Referencia a variavel de ambiente. O segredo em si nunca e devolvido a interface.",
              )}
            </p>
            <p className="bloco-micro mt-2 text-fg-faint">
              {t("officeSettings.webhook.lastDelivery", "Ultimo envio: {date}", {
                date: L.dateTime(data.webhook.lastDeliveryAt),
              })}
            </p>
          </div>
        ) : null}

        <Callout tone="info" icon={<Link2 className="h-4 w-4" aria-hidden />}>
          {t(
            "officeSettings.webhook.backoff",
            "Tentativas repetidas em 1m, 5m, 15m, 1h, 6h e 24h. Enderecos internos e privados sao bloqueados.",
          )}
        </Callout>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Send className="h-4 w-4" aria-hidden />}
            onClick={handleSaveWebhook}
          >
            {t("officeSettings.webhook.save", "Salvar webhook")}
          </Button>
          <Button variant="ghost" onClick={handleTestWebhook} disabled={!webhookUrl.trim()}>
            {t("officeSettings.webhook.test", "Enviar teste")}
          </Button>
        </div>
      </Panel>
    </div>
  );

  /* ---- Montagem por variacao ---- */

  const sections = [
    { id: "canais", label: t("officeSettings.tab.channels", "Canais"), node: channelsSection },
    { id: "whatsapp", label: t("officeSettings.tab.whatsapp", "WhatsApp"), node: whatsappSection },
    { id: "horario", label: t("officeSettings.tab.schedule", "Horario"), node: scheduleSection },
    { id: "webhook", label: t("officeSettings.tab.webhook", "Webhook"), node: webhookSection },
  ];

  const body = (() => {
    if (variant === "tabs") {
      return (
        <Tabs
          value={tab}
          onChange={setTab}
          items={sections.map((section) => ({ value: section.id, label: section.label }))}
        >
          {sections.map((section) => (
            <TabPanel key={section.id} value={section.id}>
              {section.node}
            </TabPanel>
          ))}
        </Tabs>
      );
    }

    if (variant === "cards") {
      return (
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel tone="glass" padding="lg">
            {channelsSection}
          </Panel>
          <Panel tone="glass" padding="lg">
            {whatsappSection}
          </Panel>
          <Panel tone="glass" padding="lg">
            {scheduleSection}
          </Panel>
          <Panel tone="glass" padding="lg">
            {webhookSection}
          </Panel>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-6">
        {channelsSection}
        {whatsappSection}
        {scheduleSection}
        {webhookSection}
      </div>
    );
  })();

  return (
    <BlockFrame
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      state={state}
      className="flex flex-col gap-4"
        recipe={officeSettingsRecipe}
        onAction={onAction}
      emptyAction={
        onAction ? (
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              void onAction("office.settings.channel.connect");
            }}
          >
            {t("officeSettings.empty.connect", "Conectar canal")}
          </Button>
        ) : undefined
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={MOTION}
        className="flex flex-col gap-4"
      >
        <SectionHeader
          eyebrow={data.office.name}
          title={t("officeSettings.title", "Configuracoes do consultorio")}
          description={t(
            "officeSettings.description",
            "Canais, provedor de WhatsApp, horario de atendimento e webhooks de saida.",
          )}
        />

        {data.notice ? <Callout tone="info">{data.notice}</Callout> : null}
        {needsRiskAcceptance ? (
          <Callout tone="warn" icon={<ShieldAlert className="h-4 w-4" aria-hidden />}>
            {t(
              "officeSettings.riskNotice",
              "O provedor de WhatsApp em uso nao e oficial. O risco precisa ser aceito pelo dono da plataforma antes de o canal entrar em operacao.",
            )}
          </Callout>
        ) : null}

        <div className={cn("flex flex-col gap-4")}>{body}</div>
      </motion.div>
    </BlockFrame>
  );
}

export default OfficeSettings;
