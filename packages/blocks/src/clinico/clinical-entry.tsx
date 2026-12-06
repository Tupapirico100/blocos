import * as React from "react";
import { motion } from "motion/react";
import {
  CircleAlert,
  ClipboardList,
  NotebookPen,
  Scale,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { localToUtc, utcToLocal } from "@blocos/core";
import {
  Badge,
  Button,
  Field,
  Input,
  Panel,
  Segmented,
  Select,
  Skeleton,
  Textarea,
  useBlocosLocale,
} from "@blocos/ui";
import type { BlocosFormat } from "@blocos/ui";
import { BlockFrame } from "../shared/index.js";
import type { BlockProps } from "../shared/index.js";
import { TZ } from "./format.js";
import { clinicalEntryRecipe } from "./clinical-entry.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type ClinicalEntryKind = "consulta" | "medida";

export interface ClinicalEntryMeasures {
  weightKg?: number;
  bodyFatPct?: number;
  waistCm?: number;
}

export interface ClinicalEntryData {
  patient: { id: string; name: string };
  /** Tipo de registro que o bloco vai gravar. */
  kind: ClinicalEntryKind;
  /** Consentimento de tratamento vigente. Ausente = gravacao bloqueada. */
  hasTreatmentConsent: boolean;
  treatmentConsent?: { grantedAt: string; textVersion: string } | null;
  /** Profissionais que podem registrar atendimento. */
  professionals?: string[];
  defaultProfessional?: string;
  /** Ultimas medidas conhecidas, para pre-preencher. */
  lastMeasures?: ClinicalEntryMeasures;
}

const kindLabel = (L: BlocosFormat, kind: ClinicalEntryKind): string =>
  kind === "consulta"
    ? L.t("clinical.kindConsultation", "Consulta")
    : L.t("clinical.kindMeasure", "Medida");

const kindHint = (L: BlocosFormat, kind: ClinicalEntryKind): string =>
  kind === "consulta"
    ? L.t("clinical.kindConsultationHint", "Anamnese, evolucao e orientacoes")
    : L.t("clinical.kindMeasureHint", "Peso, gordura corporal e cintura");

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function ClinicalEntry(
  props: BlockProps<ClinicalEntryData, "form" | "wizard" | "inline">,
) {
  const { data, onAction, variant = "form", state = "success", className, connectors, onRequestConnector } = props;
  const L = useBlocosLocale();
  const { t } = L;

  const [kind, setKind] = React.useState<ClinicalEntryKind>(data.kind);
  const [professional, setProfessional] = React.useState(data.defaultProfessional ?? data.professionals?.[0] ?? "");
  const [at, setAt] = React.useState(() => nowInConsultorio());
  const [summary, setSummary] = React.useState("");
  const [weight, setWeight] = React.useState(
    data.lastMeasures?.weightKg !== undefined ? String(data.lastMeasures.weightKg) : "",
  );
  const [bodyFat, setBodyFat] = React.useState(
    data.lastMeasures?.bodyFatPct !== undefined ? String(data.lastMeasures.bodyFatPct) : "",
  );
  const [waist, setWaist] = React.useState(
    data.lastMeasures?.waistCm !== undefined ? String(data.lastMeasures.waistCm) : "",
  );

  const hasConsent = Boolean(data.hasTreatmentConsent);

  /**
   * Portao de gravacao: sem consentimento de tratamento vigente nao da para
   * gravar. O `state` do BlockProps e o canal usado pelo host para sinalizar
   * o caso "forbidden" (sem consentimento) — e a ausencia de consentimento
   * nos dados tambem bloqueia.
   */
  // o estado "forbidden" (sem permissao) e do BlockFrame — ele nomeia o papel.
  // aqui so bloqueamos a GRAVACAO por falta de consentimento.
  const blocked = !hasConsent;

  const submit = () => {
    if (blocked) return;
    void onAction?.("clinical.entry.create", {
      patientId: data.patient.id,
      kind,
      professional,
      at,
      summary: summary.trim(),
      measures:
        kind === "medida"
          ? {
              weightKg: toNumber(weight),
              bodyFatPct: toNumber(bodyFat),
              waistCm: toNumber(waist),
            }
          : undefined,
    });
  };

  if (blocked) {
    return (
      <ConsentGate
        patientName={data.patient.name}
        consent={data.treatmentConsent ?? null}
        className={className}
        L={L}
      />
    );
  }

  return (
    <BlockFrame
      state={state}
      className={className}
      loading={
        <div className="flex flex-col gap-4"
      >
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      }
      empty={
        <div className="rounded-[var(--r-lg)] border border-dashed border-border p-6 text-center">
          <p className="bloco-headline">{t("clinical.emptyTitle", "Nada para registrar")}</p>
          <p className="bloco-callout mt-1 text-fg-muted">
            {t("clinical.emptyBody", "O registro de consulta ou medida aparece aqui durante o atendimento.")}
          </p>
        </div>
      }
        recipe={clinicalEntryRecipe}
        
        connectors={connectors}
        onRequestConnector={onRequestConnector}
        onAction={onAction}
      >
      <div className="flex flex-col gap-4">
        <Panel tone="solid" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent-soft text-accent-ink">
                <Stethoscope size={18} aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="bloco-title3 truncate">
                  {t("clinical.newEntry", "Novo registro para {name}", { name: data.patient.name })}
                </h2>
                <p className="bloco-caption text-fg-muted">
                  {kindHint(L, kind)}
                  {data.treatmentConsent
                    ? ` · ${t("clinical.consentVersion", "consentimento {version}", {
                        version: data.treatmentConsent.textVersion,
                      })}`
                    : ""}
                </p>
              </div>
            </div>
            <Badge tone="success" icon={<ShieldCheck size={11} aria-hidden />}>
              {t("clinical.consentActive", "Consentimento vigente")}
            </Badge>
          </div>
        </Panel>

        {variant === "wizard" ? (
          <EntryWizard
            kind={kind}
            setKind={setKind}
            professionals={data.professionals ?? []}
            professional={professional}
            setProfessional={setProfessional}
            at={at}
            setAt={setAt}
            summary={summary}
            setSummary={setSummary}
            weight={weight}
            setWeight={setWeight}
            bodyFat={bodyFat}
            setBodyFat={setBodyFat}
            waist={waist}
            setWaist={setWaist}
            onSubmit={submit}
            L={L}
          />
        ) : variant === "inline" ? (
          <EntryInline
            kind={kind}
            summary={summary}
            setSummary={setSummary}
            onSubmit={submit}
            L={L}
          />
        ) : (
          <EntryForm
            kind={kind}
            setKind={setKind}
            professionals={data.professionals ?? []}
            professional={professional}
            setProfessional={setProfessional}
            at={at}
            setAt={setAt}
            summary={summary}
            setSummary={setSummary}
            weight={weight}
            setWeight={setWeight}
            bodyFat={bodyFat}
            setBodyFat={setBodyFat}
            waist={waist}
            setWaist={setWaist}
            onSubmit={submit}
            L={L}
          />
        )}
      </div>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Portao: gravacao bloqueada                                           */
/* ------------------------------------------------------------------ */

function ConsentGate({
  patientName,
  consent,
  className,
  L,
}: {
  patientName: string;
  consent: { grantedAt: string; textVersion: string } | null;
  className?: string;
  L: BlocosFormat;
}) {
  const { t } = L;
  return (
    <div
      role="alert"
      className={`rounded-[var(--r-lg)] border border-warn/30 bg-warn-soft p-5 ${className ?? ""}`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warn-soft text-warn">
          <CircleAlert size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="bloco-headline text-warn">{t("clinical.gateTitle", "Gravacao bloqueada")}</p>
          <p className="bloco-body mt-1 text-fg-secondary">
            {t("clinical.gateBody", "Gravacao bloqueada: sem consentimento de tratamento.")}
          </p>
          <p className="bloco-caption mt-2 text-fg-muted">
            {t(
              "clinical.gateHint",
              "O prontuario de {name} so aceita gravar consultas e medidas com consentimento de tratamento vigente (art. 11). Registre o consentimento com o texto vigente do consultorio para liberar o atendimento.",
              { name: patientName },
            )}
          </p>
          {consent ? (
            <p className="bloco-caption mt-2 text-fg-muted">
              {t("clinical.lastConsent", "Ultimo consentimento registrado: {version} em {date}.", {
                version: consent.textVersion,
                date: L.dateTime(consent.grantedAt),
              })}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: formulario                                                 */
/* ------------------------------------------------------------------ */

interface EntryFieldsProps {
  kind: ClinicalEntryKind;
  setKind: (kind: ClinicalEntryKind) => void;
  professionals: string[];
  professional: string;
  setProfessional: (value: string) => void;
  at: string;
  setAt: (value: string) => void;
  summary: string;
  setSummary: (value: string) => void;
  weight: string;
  setWeight: (value: string) => void;
  bodyFat: string;
  setBodyFat: (value: string) => void;
  waist: string;
  setWaist: (value: string) => void;
  onSubmit: () => void;
  /** Idioma, moeda, fuso e textos em vigor. */
  L: BlocosFormat;
}

function EntryForm(props: EntryFieldsProps) {
  const { L } = props;
  const { t } = L;
  return (
    <Panel tone="solid" padding="md" className="flex flex-col gap-4">
      <KindPicker kind={props.kind} setKind={props.setKind} L={L} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("clinical.professional", "Profissional")} required htmlFor="clinical-entry-professional">
          <Select
            id="clinical-entry-professional"
            value={props.professional}
            onChange={(event) => props.setProfessional(event.target.value)}
          >
            {props.professionals.length === 0 ? (
              <option value="">{t("clinical.select", "Selecione")}</option>
            ) : (
              props.professionals.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))
            )}
          </Select>
        </Field>
        <Field label={t("clinical.dateTime", "Data e hora")} required htmlFor="clinical-entry-at">
          <Input
            id="clinical-entry-at"
            type="datetime-local"
            value={props.at}
            onChange={(event) => props.setAt(event.target.value)}
          />
        </Field>
      </div>

      <Field
        label={t("clinical.summary", "Resumo do atendimento")}
        hint={t(
          "clinical.summaryHint",
          "Fica no prontuario do paciente. Dado de saude: nao vai para log nem URL.",
        )}
        htmlFor="clinical-entry-summary"
      >
        <Textarea
          id="clinical-entry-summary"
          value={props.summary}
          onChange={(event) => props.setSummary(event.target.value)}
          placeholder={t("clinical.summaryPlaceholder", "Anamnese, orientacoes, plano do dia...")}
          rows={4}
        />
      </Field>

      {props.kind === "medida" ? <MeasureFields {...props} /> : null}

      <div className="flex items-center justify-end gap-2">
        <Button onClick={props.onSubmit} icon={<NotebookPen size={15} aria-hidden />}>
          {t("clinical.save", "Gravar registro")}
        </Button>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: wizard (passo a passo)                                      */
/* ------------------------------------------------------------------ */

function EntryWizard(props: EntryFieldsProps) {
  const { L } = props;
  const { t } = L;
  const [step, setStep] = React.useState(0);
  const steps = [
    t("clinical.stepType", "Tipo e atendimento"),
    t("clinical.stepDetails", "Detalhes"),
    t("clinical.stepReview", "Revisar"),
  ];

  return (
    <Panel tone="solid" padding="md" className="flex flex-col gap-4">
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border bloco-label-sm font-semibold ${
                index <= step
                  ? "border-accent bg-accent-soft text-accent-ink"
                  : "border-border text-fg-faint"
              }`}
            >
              {index + 1}
            </span>
            <span
              className={`bloco-caption ${index === step ? "text-fg" : "text-fg-muted"}`}
              aria-current={index === step ? "step" : undefined}
            >
              {label}
            </span>
            {index < steps.length - 1 ? <span className="h-px w-6 bg-border" aria-hidden /> : null}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="flex flex-col gap-4">
          <KindPicker kind={props.kind} setKind={props.setKind} L={L} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("clinical.professional", "Profissional")} required htmlFor="wizard-professional">
              <Select
                id="wizard-professional"
                value={props.professional}
                onChange={(event) => props.setProfessional(event.target.value)}
              >
                {props.professionals.length === 0 ? (
                  <option value="">{t("clinical.select", "Selecione")}</option>
                ) : (
                  props.professionals.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))
                )}
              </Select>
            </Field>
            <Field label={t("clinical.dateTime", "Data e hora")} required htmlFor="wizard-at">
              <Input
                id="wizard-at"
                type="datetime-local"
                value={props.at}
                onChange={(event) => props.setAt(event.target.value)}
              />
            </Field>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="flex flex-col gap-4">
          <Field label={t("clinical.summary", "Resumo do atendimento")} htmlFor="wizard-summary">
            <Textarea
              id="wizard-summary"
              value={props.summary}
              onChange={(event) => props.setSummary(event.target.value)}
              placeholder={t("clinical.summaryPlaceholder", "Anamnese, orientacoes, plano do dia...")}
              rows={4}
            />
          </Field>
          {props.kind === "medida" ? <MeasureFields {...props} idPrefix="wizard" /> : null}
        </div>
      ) : null}

      {step === 2 ? (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
          className="flex flex-col gap-3 rounded-[var(--r-md)] border border-border bg-surface/60 p-4"
        >
          <p className="bloco-headline text-fg">{t("clinical.reviewTitle", "Revise antes de gravar")}</p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="bloco-micro">{t("clinical.type", "Tipo")}</dt>
              <dd className="bloco-body mt-0.5 text-fg">{kindLabel(L, props.kind)}</dd>
            </div>
            <div>
              <dt className="bloco-micro">{t("clinical.professional", "Profissional")}</dt>
              <dd className="bloco-body mt-0.5 text-fg">{props.professional || "—"}</dd>
            </div>
            <div>
              <dt className="bloco-micro">{t("clinical.dateTime", "Data e hora")}</dt>
              <dd className="bloco-body mt-0.5 text-fg">{L.dateTime(toIso(props.at))}</dd>
            </div>
            <div>
              <dt className="bloco-micro">{t("clinical.measures", "Medidas")}</dt>
              <dd className="bloco-body mt-0.5 text-fg">
                {props.kind === "medida" ? describeMeasureFields(props, L) : "—"}
              </dd>
            </div>
          </dl>
          {props.summary ? (
            <p className="bloco-caption rounded-[var(--r-sm)] border border-border bg-surface/70 p-3 text-fg-secondary">
              {props.summary}
            </p>
          ) : null}
        </motion.div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="min-h-8"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          {t("clinical.back", "Voltar")}
        </Button>
        {step < steps.length - 1 ? (
          <Button
            size="sm"
            className="min-h-8"
            onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
          >
            {t("clinical.next", "Avancar")}
          </Button>
        ) : (
          <Button
            size="sm"
            className="min-h-8"
            onClick={props.onSubmit}
            icon={<NotebookPen size={14} aria-hidden />}
          >
            {t("clinical.saveShort", "Gravar")}
          </Button>
        )}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: inline (registro rapido)                                   */
/* ------------------------------------------------------------------ */

function EntryInline({
  kind,
  summary,
  setSummary,
  onSubmit,
  L,
}: {
  kind: ClinicalEntryKind;
  summary: string;
  setSummary: (value: string) => void;
  onSubmit: () => void;
  L: BlocosFormat;
}) {
  const { t } = L;
  return (
    <Panel tone="solid" padding="sm" className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Badge tone={kind === "medida" ? "info" : "accent"} icon={kind === "medida" ? <Scale size={11} aria-hidden /> : <ClipboardList size={11} aria-hidden />}>
        {kindLabel(L, kind)}
      </Badge>
      <Textarea
        value={summary}
        onChange={(event) => setSummary(event.target.value)}
        rows={1}
        placeholder={t("clinical.quickPlaceholder", "Registro rapido do atendimento...")}
        className="min-h-[40px] flex-1"
      />
      <Button onClick={onSubmit} icon={<NotebookPen size={14} aria-hidden />}>
        {t("clinical.saveShort", "Gravar")}
      </Button>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Blocos internos                                                      */
/* ------------------------------------------------------------------ */

function KindPicker({
  kind,
  setKind,
  L,
}: {
  kind: ClinicalEntryKind;
  setKind: (kind: ClinicalEntryKind) => void;
  L: BlocosFormat;
}) {
  const { t } = L;
  return (
    <Field label={t("clinical.kindLabel", "Tipo de registro")} required>
      <Segmented
        options={[
          { value: "consulta", label: t("clinical.kindConsultation", "Consulta"), hint: kindHint(L, "consulta") },
          { value: "medida", label: t("clinical.kindMeasure", "Medida"), hint: kindHint(L, "medida") },
        ]}
        value={kind}
        onChange={setKind}
      />
    </Field>
  );
}

function MeasureFields(props: EntryFieldsProps & { idPrefix?: string }) {
  const { L } = props;
  const { t } = L;
  const prefix = props.idPrefix ?? "clinical-entry";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label={t("clinical.weight", "Peso (kg)")} htmlFor={`${prefix}-weight`}>
        <Input
          id={`${prefix}-weight`}
          type="number"
          step="0.1"
          inputMode="decimal"
          value={props.weight}
          onChange={(event) => props.setWeight(event.target.value)}
          placeholder={t("clinical.weightPlaceholder", "82,4")}
        />
      </Field>
      <Field label={t("clinical.bodyFat", "Gordura corporal (%)")} htmlFor={`${prefix}-body-fat`}>
        <Input
          id={`${prefix}-body-fat`}
          type="number"
          step="0.1"
          inputMode="decimal"
          value={props.bodyFat}
          onChange={(event) => props.setBodyFat(event.target.value)}
          placeholder={t("clinical.bodyFatPlaceholder", "24,5")}
        />
      </Field>
      <Field label={t("clinical.waist", "Cintura (cm)")} htmlFor={`${prefix}-waist`}>
        <Input
          id={`${prefix}-waist`}
          type="number"
          step="0.1"
          inputMode="decimal"
          value={props.waist}
          onChange={(event) => props.setWaist(event.target.value)}
          placeholder={t("clinical.waistPlaceholder", "88")}
        />
      </Field>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

function toNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function describeMeasureFields(props: EntryFieldsProps, L: BlocosFormat): string {
  const { t } = L;
  const parts: string[] = [];
  const weight = toNumber(props.weight);
  const bodyFat = toNumber(props.bodyFat);
  const waist = toNumber(props.waist);
  if (weight !== undefined) parts.push(t("clinical.measureWeight", "{value} kg", { value: weight.toFixed(1) }));
  if (bodyFat !== undefined) parts.push(t("clinical.measureFat", "{value}% gordura", { value: bodyFat.toFixed(1) }));
  if (waist !== undefined) parts.push(t("clinical.measureWaist", "{value} cm cintura", { value: waist }));
  return parts.length > 0 ? parts.join(" · ") : t("clinical.noMeasures", "Sem medidas");
}

/**
 * "2025-03-14T15:30" -> ISO.
 * A conversao local -> UTC do fuso do consultorio (America/Sao_Paulo) faz DUAS
 * passadas por causa do DST — e por isso que usamos o helper do @blocos/core
 * em vez de `new Date(localInput)`.
 */
function toIso(localInput: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localInput);
  if (!match) return "";
  const [, year, month, day, hour, minute] = match;
  const date = localToUtc(TZ, {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: 0,
  });
  return date.toISOString();
}

/** Agora no fuso do consultorio, no formato aceito por <input type="datetime-local">. */
function nowInConsultorio(): string {
  const parts = utcToLocal(TZ, new Date());
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
