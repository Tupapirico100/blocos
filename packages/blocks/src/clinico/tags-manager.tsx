import * as React from "react";
import {
  Badge,
  Button,
  Callout,
  ConfirmDialog,
  DataTable,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Panel,
  SectionHeader,
  Select,
  Skeleton,
  Switch,
  cn,
  useBlocosLocale,
} from "@blocos/ui";
import type { BlocosFormat, Column } from "@blocos/ui";
import { ArrowRight, Pencil, ShieldAlert, Tag as TagIcon, Trash2, Zap } from "lucide-react";
import { BlockFrame } from "../shared/index.js";
import type { BlockProps } from "../shared/index.js";
import { tagsManagerRecipe } from "./tags-manager.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

/** Aparencia de um botao de acao da etiqueta. */
export type TagActionTone = "primary" | "secondary" | "ghost" | "danger";

/**
 * Como o botao de acao se comporta:
 *  - "edit"   abre o formulario de edicao da etiqueta
 *  - "link"   vira o link da contagem de pacientes
 *  - "action" e um botao comum
 * Padrao: deduzido do id ("tag.update" -> edit, "tag.open" -> link).
 */
export type TagActionKind = "action" | "edit" | "link";

export interface TagRowAction {
  /** Acao disparada: "tag.update", "tag.delete", "tag.open" ou outra. */
  id: string;
  /** Rotulo do botao (tambem o nome acessivel quando o botao e so icone). */
  label: string;
  /** Aparencia. "danger" e destrutiva: sempre passa por confirmacao. */
  tone?: TagActionTone;
  kind?: TagActionKind;
}

export interface TagToggle {
  /** Rotulo do conceito (ex.: "Esta etiqueta pode sair do consultorio"). */
  label: string;
  /** Estado atual do alternador. */
  checked: boolean;
}

export interface TagSummary {
  id: string;
  name: string;
  /** Cor da etiqueta (vira o chip). */
  color?: string;
  /** Quantos pacientes tem a etiqueta. */
  count?: number;
  /** Nota curta (ex.: "So o dono libera a saida"). */
  note?: string;
  /** Alternador da linha (permite que a etiqueta saia do consultorio). */
  toggle?: TagToggle;
  /** Acoes disponiveis nesta etiqueta. */
  actions?: TagRowAction[];
}

export interface TagRule {
  id: string;
  /** Rotulo do evento (ex.: "Consulta atendida"). */
  event: string;
  /** Codigo do evento (ex.: "appointment.attended"). */
  eventCode?: string;
  /** Nome da etiqueta que a regra aplica. */
  tagName: string;
}

export interface TagEventOption {
  value: string;
  label: string;
}

export interface TagColorOption {
  value: string;
  label: string;
}

export interface TagsManagerData {
  tags: TagSummary[];
  /** Regras "quando este evento acontecer, aplique esta etiqueta". */
  rules?: TagRule[];
  /** Eventos que o dono pode escolher numa regra. Ausente = sem formulario de regra. */
  eventOptions?: TagEventOption[];
  /** Cores que o dono pode escolher na etiqueta. Ausente = sem seletor de cor. */
  colorOptions?: TagColorOption[];
  /** O papel atual pode criar, editar e apagar etiquetas? */
  canManage: boolean;
  /**
   * Conceito "esta etiqueta pode sair do consultorio" (CRM-HOF).
   * Presente = o formulario de criacao tem o campo; ausente = nao tem.
   */
  toggle?: { label: string; hint?: string };
  /** Papeis que podem gerenciar. Ausente = usa o da receita. */
  requiredRoles?: string[];
  /** Mensagem do servidor (criou, salvou, apagou ou erro). */
  feedback?: { tone?: "success" | "error"; message: string };
}

export type TagsManagerVariant = "table" | "cards";

/* ------------------------------------------------------------------ */
/* Cores                                                               */
/* ------------------------------------------------------------------ */

/** Fundo do chip por cor (tokens do design system, nunca hex). */
const CHIP_BG: Record<string, string> = {
  gray: "bg-surface-strong border-border",
  blue: "bg-accent-soft border-transparent",
  green: "bg-success-soft border-transparent",
  amber: "bg-warn-soft border-transparent",
  red: "bg-danger-soft border-transparent",
  violet: "bg-accent-2-soft border-transparent",
};

/** Ponto de cor do chip. */
const CHIP_DOT: Record<string, string> = {
  gray: "bg-fg-faint",
  blue: "bg-accent",
  green: "bg-success",
  amber: "bg-warn",
  red: "bg-danger",
  violet: "bg-accent-2",
};

/** Nome da cor quando o host nao mandou a lista de cores. */
const COLOR_KEY: Record<string, string> = {
  gray: "tags.color.gray",
  blue: "tags.color.blue",
  green: "tags.color.green",
  amber: "tags.color.amber",
  red: "tags.color.red",
  violet: "tags.color.violet",
};

const COLOR_LABEL: Record<string, string> = {
  gray: "Cinza",
  blue: "Azul",
  green: "Verde",
  amber: "Ambar",
  red: "Vermelho",
  violet: "Violeta",
};

/** Estado local do alternador de uma etiqueta. */
interface ToggleEntry {
  /** Rascunho local, ainda nao salvo. */
  draft?: boolean;
  /** Ultimo valor enviado ao host. */
  baseline?: boolean;
}

interface EditingTag {
  tag: TagSummary;
  name: string;
  color: string;
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function TagsManager(props: BlockProps<TagsManagerData, TagsManagerVariant>) {
  const {
    data,
    onAction,
    variant = "table",
    state = "success",
    className,
    connectors,
    onRequestConnector,
  } = props;
  const L = useBlocosLocale();
  const { t } = L;

  const colorOptions = data.colorOptions ?? [];
  const eventOptions = data.eventOptions ?? [];
  const canManage = data.canManage;

  const [newName, setNewName] = React.useState("");
  const [newColor, setNewColor] = React.useState("");
  const [newCanLeave, setNewCanLeave] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  const [ruleEvent, setRuleEvent] = React.useState("");
  const [ruleTagId, setRuleTagId] = React.useState("");
  const [ruleError, setRuleError] = React.useState<string | null>(null);

  const [toggleEntries, setToggleEntries] = React.useState<Record<string, ToggleEntry>>({});
  const [editing, setEditing] = React.useState<EditingTag | null>(null);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState<TagSummary | null>(null);

  /** Valor efetivo do seletor de cor (primeira cor quando o host nao mandou). */
  const colorValue = newColor || colorOptions[0]?.value || "";
  /** Valor efetivo do seletor de evento. */
  const eventValue = ruleEvent || eventOptions[0]?.value || "";
  /** Valor efetivo do seletor de etiqueta da regra. */
  const tagValue = ruleTagId || data.tags[0]?.id || "";

  /**
   * O servidor e a verdade: quando o dado novo chega com outro valor, o
   * rascunho local e o baseline deixam de valer.
   */
  React.useEffect(() => {
    setToggleEntries((prev) => {
      let next: Record<string, ToggleEntry> | null = null;
      for (const tag of data.tags) {
        const entry = prev[tag.id];
        if (!entry) continue;
        const incoming = tag.toggle?.checked ?? false;
        const effective = entry.draft ?? entry.baseline ?? incoming;
        if (effective !== incoming) {
          next = next ?? { ...prev };
          delete next[tag.id];
        }
      }
      return next ?? prev;
    });
  }, [data.tags]);

  /** Limpa o formulario quando o host confirma a criacao (a lista cresceu). */
  const tagsSeen = React.useRef(data.tags.length);
  React.useEffect(() => {
    if (data.tags.length > tagsSeen.current) {
      setNewName("");
      setCreateError(null);
    }
    tagsSeen.current = data.tags.length;
  }, [data.tags]);

  const toggleValue = (tag: TagSummary): boolean => {
    const entry = toggleEntries[tag.id];
    if (!entry) return tag.toggle?.checked ?? false;
    return entry.draft ?? entry.baseline ?? tag.toggle?.checked ?? false;
  };

  const toggleDirty = (tag: TagSummary): boolean => {
    const entry = toggleEntries[tag.id];
    const base = entry?.baseline ?? tag.toggle?.checked ?? false;
    return toggleValue(tag) !== base;
  };

  const submitCreate = (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) {
      setCreateError(t("tags.nameRequired", "Informe o nome da etiqueta."));
      return;
    }
    setCreateError(null);
    void onAction?.("tag.create", {
      name,
      color: colorOptions.length > 0 ? colorValue : undefined,
      canLeaveClinic: data.toggle ? newCanLeave : undefined,
    });
  };

  const submitRule = (event: React.FormEvent) => {
    event.preventDefault();
    if (!eventValue) {
      setRuleError(t("tags.ruleEventRequired", "Escolha o evento."));
      return;
    }
    if (!tagValue) {
      setRuleError(t("tags.ruleTagRequired", "Escolha a etiqueta."));
      return;
    }
    setRuleError(null);
    void onAction?.("rule.create", { eventType: eventValue, tagId: tagValue });
  };

  const submitEdit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) {
      setEditError(t("tags.nameRequired", "Informe o nome da etiqueta."));
      return;
    }
    setEditError(null);
    void onAction?.("tag.update", {
      tagId: editing.tag.id,
      name,
      color: colorOptions.length > 0 ? editing.color : undefined,
    });
    setEditing(null);
  };

  const openEdit = (tag: TagSummary) => {
    setEditError(null);
    setEditing({
      tag,
      name: tag.name,
      color: tag.color ?? colorOptions[0]?.value ?? "",
    });
  };

  const saveToggle = (tag: TagSummary) => {
    const value = toggleValue(tag);
    setToggleEntries((prev) => ({ ...prev, [tag.id]: { ...prev[tag.id], baseline: value } }));
    void onAction?.("tag.toggle", { tagId: tag.id, checked: value });
  };

  const hasToggle = data.tags.some((tag) => tag.toggle);
  const hasCount = data.tags.some((tag) => tag.count !== undefined);
  // A acao "link" e consumida pela contagem de pacientes: nao vira coluna vazia.
  const hasActions = data.tags.some((tag) =>
    (tag.actions ?? []).some((action) => !(actionKind(action) === "link" && tag.count !== undefined)),
  );

  return (
    <BlockFrame
      state={state}
      className={className}
      recipe={tagsManagerRecipe}
      requiredRoles={data.requiredRoles}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      onAction={onAction}
      loading={<TagsSkeleton />}
      empty={
        <EmptyState
          icon={<TagIcon className="h-5 w-5" aria-hidden />}
          title={t("tags.emptyTitle", "Nenhuma etiqueta ainda")}
          description={t(
            "tags.emptyDescription",
            "A etiqueta classifica o paciente. Crie a primeira para comecar.",
          )}
        />
      }
      emptyAction={
        canManage ? (
          <Button type="button" variant="primary" onClick={() => void onAction?.("tag.create")}>
            {t("tags.create", "Criar etiqueta")}
          </Button>
        ) : (
          <></>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <SectionHeader
          eyebrow={t("tags.eyebrow", "Etiquetas")}
          title={t("tags.title", "Etiquetas do consultorio")}
          description={t(
            "tags.description",
            "Etiquetas para classificar pacientes e regras que aplicam uma etiqueta sozinha quando um evento acontece.",
          )}
        />

        {data.feedback ? (
          <p
            role={data.feedback.tone === "error" ? "alert" : "status"}
            className={cn(
              "rounded-[var(--r-md)] border px-3 py-2",
              data.feedback.tone === "error"
                ? "border-danger/30 bg-danger-soft text-danger"
                : "border-success/30 bg-success-soft text-success",
            )}
          >
            {data.feedback.message}
          </p>
        ) : null}

        <Callout
          tone="warn"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden />}
          title={t("tags.warningTitle", "Etiqueta e operacional")}
        >
          {t(
            "tags.warning",
            "Etiquetas sao operacionais (ex.: VIP, Indicacao, Pacote trimestral). Nao crie etiqueta com dado de saude, como diagnostico ou condicao.",
          )}
        </Callout>

        {canManage ? (
          <Panel tone="solid" padding="md" className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--r-md)] bg-accent-soft text-accent-ink">
                <TagIcon size={16} aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="bloco-title3 truncate">{t("tags.createTitle", "Nova etiqueta")}</h3>
                <p className="bloco-caption truncate text-fg-muted">
                  {t("tags.createHint", "O nome identifica a etiqueta no cadastro do paciente.")}
                </p>
              </div>
            </div>

            <form onSubmit={submitCreate} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("tags.name", "Nome")} required htmlFor="tags-new-name" error={createError}>
                  <Input
                    id="tags-new-name"
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder={t("tags.namePlaceholder", "Ex.: VIP")}
                    maxLength={60}
                  />
                </Field>
                {colorOptions.length > 0 ? (
                  <Field label={t("tags.color", "Cor")} htmlFor="tags-new-color">
                    <Select
                      id="tags-new-color"
                      value={colorValue}
                      onChange={(event) => setNewColor(event.target.value)}
                    >
                      {colorOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : null}
              </div>

              {data.toggle ? (
                <Switch
                  checked={newCanLeave}
                  onCheckedChange={setNewCanLeave}
                  label={data.toggle.label}
                  description={data.toggle.hint}
                />
              ) : null}

              <div className="flex justify-end">
                <Button type="submit" icon={<TagIcon size={15} aria-hidden />}>
                  {t("tags.create", "Criar etiqueta")}
                </Button>
              </div>
            </form>
          </Panel>
        ) : null}

        {eventOptions.length > 0 ? (
          <Panel tone="solid" padding="md" className="flex flex-col gap-4">
            <div>
              <h3 className="bloco-title3">{t("tags.rulesTitle", "Regras por evento")}</h3>
              <p className="bloco-caption mt-0.5 text-fg-muted">
                {t(
                  "tags.rulesHint",
                  "Quando o evento acontecer, a etiqueta e aplicada uma vez por evento.",
                )}
              </p>
            </div>

            <form onSubmit={submitRule} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("tags.event", "Evento")} required htmlFor="tags-rule-event">
                  <Select
                    id="tags-rule-event"
                    value={eventValue}
                    onChange={(event) => setRuleEvent(event.target.value)}
                  >
                    {eventOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                {data.tags.length > 0 ? (
                  <Field label={t("tags.tag", "Etiqueta")} required htmlFor="tags-rule-tag">
                    <Select
                      id="tags-rule-tag"
                      value={tagValue}
                      onChange={(event) => setRuleTagId(event.target.value)}
                    >
                      {data.tags.map((tag) => (
                        <option key={tag.id} value={tag.id}>
                          {tag.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : (
                  <p className="bloco-caption self-end text-fg-muted">
                    {t("tags.noTagsForRule", "Crie uma etiqueta antes de montar uma regra.")}
                  </p>
                )}
              </div>
              {ruleError ? (
                <p role="alert" className="bloco-caption text-danger">
                  {ruleError}
                </p>
              ) : null}
              <div className="flex justify-end">
                <Button type="submit" disabled={data.tags.length === 0} icon={<Zap size={15} aria-hidden />}>
                  {t("tags.createRule", "Criar regra")}
                </Button>
              </div>
            </form>
          </Panel>
        ) : null}

        {variant === "table" ? (
          <TagsTable
            data={data}
            L={L}
            canManage={canManage}
            showToggle={hasToggle}
            showCount={hasCount}
            showActions={hasActions}
            onAction={onAction}
            toggleValue={toggleValue}
            toggleDirty={toggleDirty}
            onToggleDraft={(tag, value) =>
              setToggleEntries((prev) => ({ ...prev, [tag.id]: { ...prev[tag.id], draft: value } }))
            }
            onSaveToggle={saveToggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        ) : (
          <TagsCards
            data={data}
            L={L}
            canManage={canManage}
            onAction={onAction}
            toggleValue={toggleValue}
            toggleDirty={toggleDirty}
            onToggleDraft={(tag, value) =>
              setToggleEntries((prev) => ({ ...prev, [tag.id]: { ...prev[tag.id], draft: value } }))
            }
            onSaveToggle={saveToggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        )}

        {data.rules ? <RulesPanel data={data} L={L} variant={variant} /> : null}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t("tags.deleteTitle", "Apagar a etiqueta {name}", { name: deleting?.name ?? "" })}
        description={t(
          "tags.deleteBody",
          "A etiqueta sai de {count} paciente(s). O historico fica na auditoria, mas a interface nao desfaz.",
          { count: deleting?.count ?? 0 },
        )}
        confirmLabel={t("tags.deleteConfirm", "Apagar etiqueta")}
        tone="danger"
        onConfirm={() => {
          if (deleting) void onAction?.("tag.delete", { tagId: deleting.id, count: deleting.count });
          setDeleting(null);
        }}
      />

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
            setEditError(null);
          }
        }}
        title={t("tags.editTitle", "Editar etiqueta")}
        description={t(
          "tags.editHint",
          "Renomear a etiqueta ou trocar a cor. O historico dos pacientes nao muda.",
        )}
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(null);
                setEditError(null);
              }}
            >
              {t("tags.cancel", "Cancelar")}
            </Button>
            <Button type="submit" form="tags-edit-form">
              {t("tags.save", "Salvar")}
            </Button>
          </>
        }
      >
        <form id="tags-edit-form" onSubmit={submitEdit} className="flex flex-col gap-4">
          <Field label={t("tags.name", "Nome")} required htmlFor="tags-edit-name" error={editError}>
            <Input
              id="tags-edit-name"
              value={editing?.name ?? ""}
              onChange={(event) =>
                setEditing((prev) => (prev ? { ...prev, name: event.target.value } : prev))
              }
              maxLength={60}
            />
          </Field>
          {colorOptions.length > 0 ? (
            <Field label={t("tags.color", "Cor")} htmlFor="tags-edit-color">
              <Select
                id="tags-edit-color"
                value={editing?.color ?? ""}
                onChange={(event) =>
                  setEditing((prev) => (prev ? { ...prev, color: event.target.value } : prev))
                }
              >
                {colorOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
        </form>
      </Dialog>
    </BlockFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Props das visoes                                                    */
/* ------------------------------------------------------------------ */

interface TagsViewProps {
  data: TagsManagerData;
  L: BlocosFormat;
  canManage: boolean;
  onAction?: (action: string, payload?: unknown) => void | Promise<void>;
  toggleValue: (tag: TagSummary) => boolean;
  toggleDirty: (tag: TagSummary) => boolean;
  onToggleDraft: (tag: TagSummary, value: boolean) => void;
  onSaveToggle: (tag: TagSummary) => void;
  onEdit: (tag: TagSummary) => void;
  onDelete: (tag: TagSummary) => void;
}

interface TagsTableProps extends TagsViewProps {
  showToggle: boolean;
  showCount: boolean;
  showActions: boolean;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Como o botao de acao se comporta, quando o host nao diz. */
function actionKind(action: TagRowAction): TagActionKind {
  if (action.kind) return action.kind;
  if (action.id === "tag.update") return "edit";
  if (action.id === "tag.open") return "link";
  return "action";
}

/** A acao que vira o link da contagem de pacientes. */
function linkActionOf(tag: TagSummary): TagRowAction | undefined {
  return (tag.actions ?? []).find((action) => actionKind(action) === "link");
}

/** Nome da cor: o host manda a lista; sem ela, o padrao do design system. */
function colorLabel(L: BlocosFormat, options: TagColorOption[], color: string | undefined): string {
  const { t } = L;
  const found = options.find((option) => option.value === color);
  if (found) return found.label;
  if (!color) return t("tags.colorOther", "outra cor");
  const key = COLOR_KEY[color];
  const fallback = COLOR_LABEL[color];
  if (key && fallback) return t(key, fallback);
  return t("tags.colorOther", "outra cor");
}

/* ------------------------------------------------------------------ */
/* Pecas                                                               */
/* ------------------------------------------------------------------ */

function TagChip({
  tag,
  L,
  colorOptions,
}: {
  tag: TagSummary;
  L: BlocosFormat;
  colorOptions: TagColorOption[];
}) {
  const { t } = L;
  const color = tag.color ?? "gray";
  const label = colorLabel(L, colorOptions, tag.color);
  return (
    <span
      className={cn(
        "bloco-label inline-flex h-6 max-w-full w-fit items-center gap-1.5 rounded-[var(--r-pill)] border px-2 text-fg",
        CHIP_BG[color] ?? "bg-surface-strong border-border",
      )}
      title={tag.name}
    >
      <span
        className={cn("h-2 w-2 shrink-0 rounded-full", CHIP_DOT[color] ?? "bg-fg-faint")}
        aria-hidden
      />
      <span className="truncate">{tag.name}</span>
      <span className="sr-only">{t("tags.colorOf", "cor {color}", { color: label })}</span>
    </span>
  );
}

function PatientCount({
  tag,
  L,
  link,
  onAction,
}: {
  tag: TagSummary;
  L: BlocosFormat;
  link?: TagRowAction;
  onAction?: (action: string, payload?: unknown) => void | Promise<void>;
}) {
  const { t } = L;
  if (tag.count === undefined) {
    return <span className="text-fg-muted">{t("tags.dash", "\u2014")}</span>;
  }
  const label = t("tags.patientCount", "{count} paciente(s)", { count: tag.count });
  if (!link) {
    return <span className="tabular-nums text-fg-secondary">{label}</span>;
  }
  const aria = t(
    "tags.openPatients",
    "Ver os {count} paciente(s) com a etiqueta {name}",
    { count: tag.count, name: tag.name },
  );
  return (
    <button
      type="button"
      onClick={() => void onAction?.(link.id, { tagId: tag.id })}
      aria-label={aria}
      title={aria}
      className="inline-flex min-h-8 items-center gap-1 rounded-[var(--r-sm)] px-1 text-accent-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {label}
      <ArrowRight size={12} aria-hidden />
    </button>
  );
}

function ToggleControl({
  tag,
  L,
  value,
  dirty,
  canManage,
  onChange,
  onSave,
}: {
  tag: TagSummary;
  L: BlocosFormat;
  value: boolean;
  dirty: boolean;
  canManage: boolean;
  onChange: (value: boolean) => void;
  onSave: () => void;
}) {
  const { t } = L;
  if (!tag.toggle) return null;
  return (
    <div className="flex flex-col items-start gap-1.5">
      <span className="flex items-center gap-2">
        <Switch
          checked={value}
          onCheckedChange={onChange}
          label={
            <span className="sr-only">
              {t("tags.toggleRowLabel", "{label}: {name}", { label: tag.toggle.label, name: tag.name })}
            </span>
          }
        />
        <Badge tone={value ? "success" : "neutral"}>
          {value ? t("tags.canLeave", "Pode sair") : t("tags.staysInside", "Fica dentro")}
        </Badge>
      </span>
      {canManage ? (
        <Button type="button" size="sm" variant="secondary" onClick={onSave} disabled={!dirty}>
          {t("tags.save", "Salvar")}
        </Button>
      ) : null}
    </div>
  );
}

function TagActions({
  tag,
  L,
  canManage,
  onAction,
  onEdit,
  onDelete,
}: {
  tag: TagSummary;
  L: BlocosFormat;
  canManage: boolean;
  onAction?: (action: string, payload?: unknown) => void | Promise<void>;
  onEdit: (tag: TagSummary) => void;
  onDelete: (tag: TagSummary) => void;
}) {
  const { t } = L;
  const actions = (tag.actions ?? []).filter(
    (action) => !(actionKind(action) === "link" && tag.count !== undefined),
  );
  if (actions.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {actions.map((action, index) => {
        const kind = actionKind(action);
        const key = action.id + "-" + index;
        if (kind === "edit") {
          if (!canManage) return null;
          return (
            <IconButton
              key={key}
              label={action.label}
              size="icon-sm"
              variant="ghost"
              onClick={() => onEdit(tag)}
            >
              <Pencil size={14} aria-hidden />
            </IconButton>
          );
        }
        if (action.tone === "danger") {
          if (!canManage) return null;
          return (
            <IconButton
              key={key}
              label={action.label}
              size="icon-sm"
              variant="danger-ghost"
              onClick={() => onDelete(tag)}
            >
              <Trash2 size={14} aria-hidden />
            </IconButton>
          );
        }
        return (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={
              action.tone === "primary" ? "primary" : action.tone === "ghost" ? "ghost" : "secondary"
            }
            onClick={() => void onAction?.(action.id, { tagId: tag.id })}
          >
            {action.label}
          </Button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: tabela                                                     */
/* ------------------------------------------------------------------ */

function TagsTable(props: TagsTableProps) {
  const {
    data,
    L,
    canManage,
    showToggle,
    showCount,
    showActions,
    onAction,
    toggleValue,
    toggleDirty,
    onToggleDraft,
    onSaveToggle,
    onEdit,
    onDelete,
  } = props;
  const { t } = L;
  const colorOptions = data.colorOptions ?? [];

  const columns: Array<Column<TagSummary>> = [
    {
      key: "tag",
      header: t("tags.col.tag", "Etiqueta"),
      render: (tag) => (
        <span className="flex min-w-0 flex-col gap-0.5">
          <TagChip tag={tag} L={L} colorOptions={colorOptions} />
          {tag.note ? (
            <span className="bloco-caption truncate text-fg-muted" title={tag.note}>
              {tag.note}
            </span>
          ) : null}
        </span>
      ),
    },
  ];

  if (showCount) {
    columns.push({
      key: "patients",
      header: t("tags.col.patients", "Pacientes"),
      align: "right",
      width: "150px",
      render: (tag) => (
        <PatientCount tag={tag} L={L} link={linkActionOf(tag)} onAction={onAction} />
      ),
    });
  }

  if (showToggle) {
    columns.push({
      key: "canLeave",
      header: t("tags.col.canLeave", "Saida do consultorio"),
      width: "220px",
      render: (tag) => (
        <ToggleControl
          tag={tag}
          L={L}
          value={toggleValue(tag)}
          dirty={toggleDirty(tag)}
          canManage={canManage}
          onChange={(value) => onToggleDraft(tag, value)}
          onSave={() => onSaveToggle(tag)}
        />
      ),
    });
  }

  if (showActions) {
    columns.push({
      key: "actions",
      header: t("tags.col.actions", "Acoes"),
      align: "right",
      width: "130px",
      render: (tag) => (
        <TagActions
          tag={tag}
          L={L}
          canManage={canManage}
          onAction={onAction}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ),
    });
  }

  return (
    <Panel tone="solid" padding="none">
      <DataTable
        columns={columns}
        rows={data.tags}
        rowKey={(tag) => tag.id}
        empty={
          <p className="bloco-callout px-4 py-6 text-center text-fg-muted">
            {t("tags.noneFound", "Nenhuma etiqueta encontrada.")}
          </p>
        }
      />
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Variacao: cartoes                                                    */
/* ------------------------------------------------------------------ */

function TagsCards(props: TagsViewProps) {
  const { data, L, canManage, onAction, toggleValue, toggleDirty, onToggleDraft, onSaveToggle, onEdit, onDelete } =
    props;
  const { t } = L;
  const colorOptions = data.colorOptions ?? [];

  if (data.tags.length === 0) {
    return (
      <div className="rounded-[var(--r-lg)] border border-dashed border-border px-4 py-8 text-center">
        <p className="bloco-callout text-fg-muted">{t("tags.noneFound", "Nenhuma etiqueta encontrada.")}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.tags.map((tag) => (
        <Panel key={tag.id} tone="solid" padding="md" className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <span className="flex min-w-0 flex-col gap-1">
              <TagChip tag={tag} L={L} colorOptions={colorOptions} />
              {tag.note ? (
                <span className="bloco-caption truncate text-fg-muted" title={tag.note}>
                  {tag.note}
                </span>
              ) : null}
            </span>
            <TagActions
              tag={tag}
              L={L}
              canManage={canManage}
              onAction={onAction}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </div>

          <span className="flex items-center justify-between gap-2">
            <PatientCount tag={tag} L={L} link={linkActionOf(tag)} onAction={onAction} />
          </span>

          {tag.toggle ? (
            <ToggleControl
              tag={tag}
              L={L}
              value={toggleValue(tag)}
              dirty={toggleDirty(tag)}
              canManage={canManage}
              onChange={(value) => onToggleDraft(tag, value)}
              onSave={() => onSaveToggle(tag)}
            />
          ) : null}
        </Panel>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Regras                                                               */
/* ------------------------------------------------------------------ */

function RulesPanel({
  data,
  L,
  variant,
}: {
  data: TagsManagerData;
  L: BlocosFormat;
  variant: TagsManagerVariant;
}) {
  const { t } = L;
  const rules = data.rules ?? [];
  const columns: Array<Column<TagRule>> = [
    {
      key: "tag",
      header: t("tags.col.ruleTag", "Etiqueta"),
      render: (rule) => <span className="bloco-headline text-fg">{rule.tagName}</span>,
    },
    {
      key: "event",
      header: t("tags.col.ruleEvent", "Evento"),
      render: (rule) => (
        <span className="flex min-w-0 items-center gap-2">
          <ArrowRight size={12} aria-hidden className="shrink-0 text-fg-faint" />
          <span className="truncate text-fg-secondary" title={rule.event}>
            {rule.event}
          </span>
          {rule.eventCode ? (
            <span className="bloco-mono shrink-0 text-fg-faint">{rule.eventCode}</span>
          ) : null}
        </span>
      ),
    },
  ];

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
      <h3 className="bloco-title3">{t("tags.rulesTitle", "Regras por evento")}</h3>
      <p className="bloco-caption text-fg-muted">
        {t("tags.rulesListHint", "A etiqueta e aplicada quando o evento acontece.")}
      </p>
    </div>
  );

  if (variant === "cards") {
    return (
      <Panel tone="solid" padding="none" className="flex flex-col">
        {header}
        {rules.length === 0 ? (
          <p className="bloco-callout px-4 py-6 text-center text-fg-muted">
            {t("tags.emptyRules", "Nenhuma regra ainda.")}
          </p>
        ) : (
          <div className="grid gap-2 p-3 sm:grid-cols-2">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex min-w-0 flex-col gap-1 rounded-[var(--r-md)] border border-border bg-surface/60 px-3 py-2"
              >
                <span className="bloco-headline min-w-0 truncate text-fg" title={rule.tagName}>
                  {rule.tagName}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-fg-secondary">
                  <ArrowRight size={12} aria-hidden className="shrink-0 text-fg-faint" />
                  <span className="min-w-0 truncate" title={rule.event}>
                    {rule.event}
                  </span>
                  {rule.eventCode ? (
                    <span className="bloco-mono shrink-0 text-fg-faint">{rule.eventCode}</span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    );
  }

  return (
    <Panel tone="solid" padding="none" className="flex flex-col">
      {header}
      <DataTable
        columns={columns}
        rows={rules}
        rowKey={(rule) => rule.id}
        empty={
          <p className="bloco-callout px-4 py-6 text-center text-fg-muted">
            {t("tags.emptyRules", "Nenhuma regra ainda.")}
          </p>
        }
      />
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Esqueleto (carregando)                                               */
/* ------------------------------------------------------------------ */

function TagsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-3 w-80" />
      </div>
      <Skeleton className="h-40 w-full rounded-[var(--r-lg)]" />
      <Skeleton className="h-24 w-full rounded-[var(--r-lg)]" />
    </div>
  );
}
