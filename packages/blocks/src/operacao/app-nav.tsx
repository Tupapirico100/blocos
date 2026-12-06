import * as React from "react";
import { LogOut, Menu } from "lucide-react";
import { Button, Drawer, IconButton, cn, useBlocosLocale } from "@blocos/ui";
import { BlockFrame, type BlockProps } from "../shared/index.js";
import { appNavRecipe } from "./app-nav.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type AppNavVariant = "sidebar" | "topbar";

export interface AppNavLink {
  href: string;
  label: string;
  /** Marca o link como a pagina atual, quando o app ja sabe. */
  current?: boolean;
}

export interface AppNavData {
  brand: { name: string; href: string };
  /** Links da operacao do dia. */
  links: AppNavLink[];
  /** Links da area de administracao, quando o app tem uma. */
  adminLinks?: AppNavLink[];
  /** Prefixos de rota que ativam a area de administracao. */
  adminPrefixes?: string[];
  /** Rota atual: marca o link ativo e troca de area. */
  pathname?: string;
  user?: { name?: string; email?: string };
}

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function AppNav(props: BlockProps<AppNavData, AppNavVariant>) {
  const {
    data,
    onAction,
    variant = "sidebar",
    state,
    connectors,
    onRequestConnector,
    className,
  } = props;
  const { t } = useBlocosLocale();
  const [open, setOpen] = React.useState(false);

  const pathname = data.pathname ?? "";
  const inAdminArea = (data.adminPrefixes ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const links = data.adminLinks && inAdminArea ? data.adminLinks : data.links;

  const isCurrent = (link: AppNavLink) =>
    link.current ?? (pathname === link.href || pathname.startsWith(`${link.href}/`));

  // Uma navegacao fecha o menu.
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const linkList = (
    <ul
      className={cn(
        "m-0 flex list-none gap-1 p-0",
        variant === "sidebar" ? "flex-col" : "flex-row flex-wrap items-center",
      )}
    >
      {links.map((link) => {
        const current = isCurrent(link);
        return (
          <li key={link.href}>
            <a
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center rounded-[var(--r-md)] px-3 bloco-callout transition-colors",
                "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent",
                current
                  ? "bg-accent-soft font-medium text-accent-ink"
                  : "text-fg-secondary hover:bg-surface-active hover:text-fg",
              )}
            >
              {link.label}
            </a>
          </li>
        );
      })}
    </ul>
  );

  const account = (
    <div className="flex flex-col gap-2">
      {data.user?.name || data.user?.email ? (
        <p className="bloco-caption break-words text-fg-muted" title={data.user?.email}>
          {data.user?.name ?? data.user?.email}
        </p>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        icon={<LogOut className="h-4 w-4" aria-hidden />}
        onClick={() => void onAction?.("auth.signOut")}
      >
        {t("appNav.signOut", "Sair")}
      </Button>
    </div>
  );

  const brandLink = (
    <a
      href={data.brand.href}
      className="bloco-title3 break-words text-fg transition-colors hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {data.brand.name}
    </a>
  );

  return (
    <BlockFrame
      state={state}
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      recipe={appNavRecipe}
      onAction={onAction}
      className={className}
    >
      <nav
        aria-label={t("appNav.label", "Menu principal")}
        className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
      >
        {/* Tela estreita: marca + botao de menu. */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          {brandLink}
          <IconButton
            type="button"
            label={t("appNav.openMenu", "Abrir menu")}
            size="icon-sm"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </IconButton>
        </div>

        {/* Tela larga: marca, links e conta. */}
        <div
          className={cn(
            "hidden lg:flex",
            variant === "sidebar"
              ? "w-full flex-col gap-4"
              : "w-full flex-row items-center justify-between gap-6",
          )}
        >
          {brandLink}
          {linkList}
          {account}
        </div>
      </nav>

      <Drawer
        open={open}
        onOpenChange={setOpen}
        title={data.brand.name}
        side="left"
        footer={account}
      >
        {linkList}
      </Drawer>
    </BlockFrame>
  );
}

export default AppNav;
