import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Panel, cn, useBlocosLocale } from "@blocos/ui";
import { BlockFrame, type BlockProps } from "../shared/index.js";
import { officeHomeRecipe } from "./office-home.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type OfficeHomeVariant = "cards" | "list";

export interface OfficeHomeArea {
  href: string;
  title: string;
  /** Uma linha dizendo para que serve a area. */
  description: string;
}

export interface OfficeHomeData {
  office: { name: string };
  tagline?: string;
  areas: OfficeHomeArea[];
  /** Caminho de volta para a administracao da plataforma (so para o admin). */
  backToAdmin?: { href: string; label: string };
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function OfficeHome(props: BlockProps<OfficeHomeData, OfficeHomeVariant>) {
  const {
    data,
    variant = "cards",
    state,
    connectors,
    onRequestConnector,
    onAction,
    className,
  } = props;
  const { t } = useBlocosLocale();

  return (
    <BlockFrame
      state={state}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      recipe={officeHomeRecipe}
      onAction={onAction}
      className={className}
      empty={
        <p className="bloco-callout text-fg-muted">
          {t("officeHome.empty", "Nenhuma area disponivel para este consultorio.")}
        </p>
      }
    >
      <div className="flex w-full flex-col gap-4">
        <header className="flex flex-col gap-1">
          {/* O titulo de topo do bloco e h2: a pagina e dona do h1. */}
          <h2 className="bloco-title2 break-words">{data.office.name}</h2>
          {data.tagline ? <p className="bloco-callout text-fg-muted">{data.tagline}</p> : null}
          {data.backToAdmin ? (
            <a
              href={data.backToAdmin.href}
              className="bloco-callout text-accent-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {data.backToAdmin.label}
            </a>
          ) : null}
        </header>

        <nav aria-label={t("officeHome.areasLabel", "Areas do consultorio")}>
          {variant === "cards" ? (
            <ul className="m-0 grid list-none gap-3 p-0 @container grid-cols-1 @[520px]:grid-cols-2 @[860px]:grid-cols-3">
              {data.areas.map((area) => (
                <li key={area.href}>
                  <Panel
                    tone="solid"
                    padding="md"
                    className="h-full transition-colors hover:border-border-strong"
                  >
                    <a
                      href={area.href}
                      onClick={() => void onAction?.("nav.open", { href: area.href })}
                      className="group flex h-full flex-col gap-1 rounded-[var(--r-md)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <strong className="bloco-headline break-words text-fg">{area.title}</strong>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-fg-faint transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                      <span className="bloco-caption break-words text-fg-muted">{area.description}</span>
                    </a>
                  </Panel>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-border rounded-[var(--r-lg)] border border-border p-0">
              {data.areas.map((area) => (
                <li key={area.href}>
                  <a
                    href={area.href}
                    onClick={() => void onAction?.("nav.open", { href: area.href })}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-active focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <strong className="bloco-callout break-words text-fg">{area.title}</strong>
                      <span className="bloco-caption break-words text-fg-muted">{area.description}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-fg-faint" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </div>
    </BlockFrame>
  );
}

export default OfficeHome;
