import * as React from "react";
import { Building2, LogOut, ShieldCheck } from "lucide-react";
import { Badge, Button, Panel, cn, useBlocosLocale } from "@blocos/ui";
import { BlockFrame, type BlockProps } from "../shared/index.js";
import { officeSwitcherRecipe } from "./office-switcher.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type OfficeSwitcherVariant = "cards" | "list";

/** `platform` = acesso concedido pelo dono da plataforma. */
export type OfficeSwitcherAccessSource = "member" | "platform";

export interface OfficeSwitcherOffice {
  id: string;
  name: string;
  /** Papel ja traduzido pelo app (o glossario e do app). */
  roleLabel: string;
  accessSource: OfficeSwitcherAccessSource;
  /** Rotulo da origem do acesso, quando `platform`. */
  accessLabel?: string;
}

export interface OfficeSwitcherData {
  userEmail?: string;
  offices: OfficeSwitcherOffice[];
  /** Quando nao ha consultorio: o que oferecer (ex.: criar o primeiro). */
  emptyAction?: { href: string; label: string };
  /** Texto do estado vazio, quando o app quer dizer algo especifico. */
  emptyText?: string;
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function OfficeSwitcher(props: BlockProps<OfficeSwitcherData, OfficeSwitcherVariant>) {
  const {
    data,
    onAction,
    variant = "cards",
    state,
    connectors,
    onRequestConnector,
    className,
  } = props;
  const { t } = useBlocosLocale();

  return (
    <BlockFrame
      state={state}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      recipe={officeSwitcherRecipe}
      onAction={onAction}
      className={className}
      empty={
        <div className="flex flex-col items-start gap-3">
          <p className="bloco-callout text-fg-muted">
            {data.emptyText ?? t("officeSwitcher.empty", "Voce ainda nao faz parte de nenhum consultorio.")}
          </p>
          {data.emptyAction ? (
            <a
              href={data.emptyAction.href}
              className="bloco-callout text-accent-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {data.emptyAction.label}
            </a>
          ) : null}
        </div>
      }
    >
      <div className="flex w-full flex-col gap-4">
        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {/* O titulo de topo do bloco e h2: a pagina e dona do h1. */}
            <h2 className="bloco-title2">{t("officeSwitcher.title", "Escolha o consultorio")}</h2>
            {data.userEmail ? (
              <p className="bloco-caption break-words text-fg-muted" title={data.userEmail}>
                {data.userEmail}
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={<LogOut className="h-4 w-4" aria-hidden />}
            onClick={() => void onAction?.("auth.signOut")}
          >
            {t("officeSwitcher.signOut", "Sair")}
          </Button>
        </header>

        {variant === "cards" ? (
          <ul className="m-0 grid list-none gap-3 p-0 @container grid-cols-1 @[520px]:grid-cols-2">
            {data.offices.map((office) => (
              <li key={office.id}>
                <Panel tone="solid" padding="md" className="h-full">
                  <button
                    type="button"
                    onClick={() => void onAction?.("office.switch", { officeId: office.id })}
                    className="flex w-full items-center justify-between gap-3 rounded-[var(--r-md)] text-left focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="flex min-w-0 items-start gap-2">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-fg-faint" aria-hidden />
                      <span className="min-w-0">
                        <span className="bloco-headline block break-words text-fg">{office.name}</span>
                        <span className="bloco-caption block break-words text-fg-muted">
                          {office.roleLabel}
                        </span>
                      </span>
                    </span>
                    {office.accessSource === "platform" ? (
                      <Badge tone="accent" icon={<ShieldCheck className="h-3 w-3" aria-hidden />} className="shrink-0">
                        {office.accessLabel ?? t("officeSwitcher.platformAccess", "Acesso da plataforma")}
                      </Badge>
                    ) : null}
                  </button>
                </Panel>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-border rounded-[var(--r-lg)] border border-border p-0">
            {data.offices.map((office) => (
              <li key={office.id}>
                <button
                  type="button"
                  onClick={() => void onAction?.("office.switch", { officeId: office.id })}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-active focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-fg-faint" aria-hidden />
                    <span className="min-w-0">
                      <span className="bloco-callout block break-words text-fg">{office.name}</span>
                      <span className="bloco-caption block break-words text-fg-muted">
                        {office.roleLabel}
                      </span>
                    </span>
                  </span>
                  {office.accessSource === "platform" ? (
                    <Badge tone="accent" icon={<ShieldCheck className="h-3 w-3" aria-hidden />} className="shrink-0">
                      {office.accessLabel ?? t("officeSwitcher.platformAccess", "Acesso da plataforma")}
                    </Badge>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BlockFrame>
  );
}

export default OfficeSwitcher;
