import * as React from "react";
import { motion } from "motion/react";
import { Crown, Link2, Mail, ShieldCheck, Trash2, UserMinus, UserPlus, UsersRound } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Callout,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Field,
  Input,
  Panel,
  SectionHeader,
  Select,
  cn,
  useBlocosLocale,
  type BlocosFormat,
} from "@blocos/ui";
import { BlockFrame, requiresOf, rolesOf, type BlockProps } from "../shared/index.js";
import { officeTeamRecipe } from "./office-team.recipe.js";

/* ------------------------------------------------------------------ */
/* Contrato de dados                                                    */
/* ------------------------------------------------------------------ */

export type OfficeTeamVariant = "list" | "cards" | "table";
export type OfficeTeamRole = "owner" | "nutritionist" | "receptionist";
/** `platform` = acesso concedido pelo dono da plataforma. */
export type OfficeTeamAccessSource = "member" | "platform";
export type OfficeTeamMemberStatus = "active" | "invited" | "suspended";
export type OfficeTeamInviteStatus = "pending" | "accepted" | "expired";

export interface OfficeTeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: OfficeTeamRole;
  accessSource: OfficeTeamAccessSource;
  status: OfficeTeamMemberStatus;
  joinedAt?: string;
}

export interface OfficeTeamInvite {
  id: string;
  email: string;
  role: OfficeTeamRole;
  /**
   * Trecho final do hash do token de convite.
   * O token em claro NUNCA e entregue ao cliente — a URL vai pelo backend.
   */
  tokenPreview: string;
  createdAt: string;
  expiresAt: string;
  status: OfficeTeamInviteStatus;
}

export interface OfficeTeamData {
  office: { id: string; name: string };
  members: OfficeTeamMember[];
  invites: OfficeTeamInvite[];
  /** Papel de quem esta olhando a equipe. */
  viewerRole: OfficeTeamRole;
}

const MOTION = { duration: 0.24, ease: [0.32, 0.72, 0, 1] } as const;

/** Nome do papel, no idioma do `LocaleProvider`. */
const roleLabel = (L: BlocosFormat, role: OfficeTeamRole): string =>
  ({
    owner: L.t("team.role.owner", "Dono do consultorio"),
    nutritionist: L.t("team.role.nutritionist", "Nutricionista"),
    receptionist: L.t("team.role.receptionist", "Recepcionista"),
  })[role];

const MEMBER_STATUS_TONE: Record<OfficeTeamMemberStatus, "success" | "warn" | "neutral"> = {
  active: "success",
  invited: "warn",
  suspended: "neutral",
};

/** Situacao do membro, no idioma do `LocaleProvider`. */
const memberStatusLabel = (L: BlocosFormat, status: OfficeTeamMemberStatus): string =>
  ({
    active: L.t("team.memberStatus.active", "Ativo"),
    invited: L.t("team.memberStatus.invited", "Convidado"),
    suspended: L.t("team.memberStatus.suspended", "Suspenso"),
  })[status];

const INVITE_STATUS_TONE: Record<OfficeTeamInviteStatus, "warn" | "success" | "neutral"> = {
  pending: "warn",
  accepted: "success",
  expired: "neutral",
};

/** Situacao do convite, no idioma do `LocaleProvider`. */
const inviteStatusLabel = (L: BlocosFormat, status: OfficeTeamInviteStatus): string =>
  ({
    pending: L.t("team.inviteStatus.pending", "Pendente"),
    accepted: L.t("team.inviteStatus.accepted", "Aceito"),
    expired: L.t("team.inviteStatus.expired", "Expirado"),
  })[status];

/* ------------------------------------------------------------------ */
/* Bloco                                                                */
/* ------------------------------------------------------------------ */

export function OfficeTeam(props: BlockProps<OfficeTeamData, OfficeTeamVariant>) {
  const { data, onAction, variant = "list", state, connectors, onRequestConnector } = props;

  const L = useBlocosLocale();
  const { t } = L;

  const [showInvite, setShowInvite] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<OfficeTeamRole>("nutritionist");
  /** Confirmacao pendente de uma acao destrutiva. */
  const [confirmando, setConfirmando] = React.useState<{ acao: string; payload?: unknown } | null>(
    null,
  );

  const platformMembers = data.members.filter((member) => member.accessSource === "platform");
  const pendingInvites = data.invites.filter((invite) => invite.status === "pending");

  const confirmPayload = (confirmando?.payload ?? {}) as {
    memberId?: string;
    inviteId?: string;
  };
  const membroEmConfirmacao =
    confirmando?.acao === "office.team.remove"
      ? (data.members.find((member) => member.id === confirmPayload.memberId) ?? null)
      : null;
  const conviteEmConfirmacao =
    confirmando?.acao === "office.team.revokeInvite"
      ? (data.invites.find((invite) => invite.id === confirmPayload.inviteId) ?? null)
      : null;
  const primeiroNome = (nome?: string) => (nome ? nome.split(" ")[0] ?? nome : "");

  const handleInvite = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onAction?.("office.team.invite", { email: inviteEmail.trim(), role: inviteRole });
    setInviteEmail("");
    setShowInvite(false);
  };

  const handleDemote = (member: OfficeTeamMember) => {
    void onAction?.("office.team.demote", { memberId: member.id });
  };

  const handleRemove = (member: OfficeTeamMember) => {
    setConfirmando({ acao: "office.team.remove", payload: { memberId: member.id } });
  };

  const handleCopyInvite = (invite: OfficeTeamInvite) => {
    void onAction?.("office.team.copyInviteLink", { inviteId: invite.id });
  };

  const handleRevokeInvite = (invite: OfficeTeamInvite) => {
    setConfirmando({ acao: "office.team.revokeInvite", payload: { inviteId: invite.id } });
  };

  /* ---- Cabecalho ---- */

  const header = (
    <SectionHeader
      eyebrow={data.office.name}
      title={t("team.title", "Equipe e acessos")}
      description={t(
        "team.description",
        "Quem tem acesso ao consultorio, com qual papel e por onde o acesso entrou.",
      )}
      actions={
        <Button icon={<UserPlus className="h-4 w-4" aria-hidden />} onClick={() => setShowInvite((v) => !v)}>
          {t("team.invite", "Convidar")}
        </Button>
      }
    />
  );

  /* ---- Formulario de convite ---- */

  const inviteForm = showInvite ? (
    <Panel tone="outline" padding="md" className="flex flex-col gap-4">
      <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
        <Field
          label={t("team.inviteForm.emailLabel", "E-mail do convidado")}
          htmlFor="office-team-invite-email"
          className="flex-1"
        >
          <Input
            id="office-team-invite-email"
            type="email"
            inputMode="email"
            placeholder={t("team.inviteForm.emailPlaceholder", "convidado@exemplo.com.br")}
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
          />
        </Field>
        <Field label={t("team.inviteForm.roleLabel", "Papel")} htmlFor="office-team-invite-role" className="sm:w-56">
          <Select
            id="office-team-invite-role"
            value={inviteRole}
            onChange={(event) => setInviteRole(event.target.value as OfficeTeamRole)}
          >
            <option value="nutritionist">{roleLabel(L, "nutritionist")}</option>
            <option value="receptionist">{roleLabel(L, "receptionist")}</option>
            <option value="owner">{roleLabel(L, "owner")}</option>
          </Select>
        </Field>
        <Button type="submit">{t("team.inviteForm.submit", "Enviar convite")}</Button>
      </form>
      <p className="bloco-micro text-fg-faint">
        {t(
          "team.inviteForm.hint",
          "O convite vira um link com token de uso unico. Voce ve apenas o final do hash — o token em claro nunca e devolvido ao navegador.",
        )}
      </p>
    </Panel>
  ) : null;

  /* ---- Convites pendentes ---- */

  const invitesPanel = (
    <Panel tone="glass" padding="md" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-accent-ink" aria-hidden />
        <p className="bloco-headline">{t("team.invites.title", "Convites por link")}</p>
        <Badge tone="outline">{pendingInvites.length}</Badge>
      </div>

      {data.invites.length === 0 ? (
        <p className="bloco-caption text-fg-muted">
          {t("team.invites.empty", "Nenhum convite enviado ainda.")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.invites.map((invite) => (
            <li
              key={invite.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-md)] border border-border bg-surface/60 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate bloco-control text-fg">{invite.email}</p>
                <p className="bloco-caption text-fg-muted">
                  {roleLabel(L, invite.role)} · {t("team.invites.token", "token")}{" "}
                  <span className="bloco-mono text-fg-secondary">{invite.tokenPreview}</span> ·{" "}
                  {t("team.invites.expiresAt", "expira em {date}", { date: L.date(invite.expiresAt) })}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={INVITE_STATUS_TONE[invite.status]}>
                  {inviteStatusLabel(L, invite.status)}
                </Badge>
                {invite.status === "pending" ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Link2 className="h-3.5 w-3.5" aria-hidden />}
                      aria-label={t("team.invites.copyLabel", "Copiar link do convite de {email}", {
                        email: invite.email,
                      })}
                      onClick={() => handleCopyInvite(invite)}
                    >
                      {t("team.invites.copy", "Copiar link")}
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
                      aria-label={t("team.invites.revokeLabel", "Revogar convite de {email}", {
                        email: invite.email,
                      })}
                      onClick={() => handleRevokeInvite(invite)}
                    >
                      {t("team.invites.revoke", "Revogar")}
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );

  /* ---- Acoes de um membro ---- */

  const memberActions = (member: OfficeTeamMember) => {
    const isPlatformAccess = member.accessSource === "platform";
    return (
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          icon={<UserMinus className="h-3.5 w-3.5" aria-hidden />}
          disabled={isPlatformAccess || member.role === "receptionist"}
          aria-label={t("team.member.demoteLabel", "Rebaixar {name}", { name: member.name })}
          title={
            isPlatformAccess
              ? t(
                  "team.member.demoteTitle.platform",
                  "Acesso do dono da plataforma nao pode ser rebaixado",
                )
              : t("team.member.demoteTitle.default", "Rebaixar o papel deste membro")
          }
          onClick={() => handleDemote(member)}
        >
          {t("team.member.demote", "Rebaixar")}
        </Button>
        <Button
          variant="danger-ghost"
          size="sm"
          icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
          disabled={isPlatformAccess}
          aria-label={t("team.member.removeLabel", "Remover {name} da equipe", { name: member.name })}
          title={
            isPlatformAccess
              ? t(
                  "team.member.removeTitle.platform",
                  "Acesso do dono da plataforma nao pode ser removido",
                )
              : t("team.member.removeTitle.default", "Remover o acesso deste membro")
          }
          onClick={() => handleRemove(member)}
        >
          {t("team.member.remove", "Remover")}
        </Button>
      </div>
    );
  };

  /* ---- Variacao lista ---- */

  const listVariant = (
    <ul className="flex flex-col gap-2">
      {data.members.map((member) => {
        const isPlatformAccess = member.accessSource === "platform";
        return (
          <li
            key={member.id}
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-[var(--r-lg)] border border-border bg-surface/60 px-4 py-3",
              isPlatformAccess && "border-accent/40 bg-accent-soft/20",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={member.name} />
              <div className="min-w-0">
                <p className="flex items-center gap-2 truncate bloco-control font-medium text-fg">
                  {member.name}
                  {isPlatformAccess ? (
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden />
                  ) : null}
                </p>
                <p className="bloco-caption truncate text-fg-muted">
                  {member.email}
                  {member.phone ? ` · ${member.phone}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
                {roleLabel(L, member.role)}
              </Badge>
              {isPlatformAccess ? (
                <Badge tone="accent" icon={<Crown className="h-3 w-3" aria-hidden />}>
                  {t("team.access.platform", "Acesso do dono da plataforma")}
                </Badge>
              ) : (
                <Badge tone="outline">{t("team.access.member", "Membro do consultorio")}</Badge>
              )}
              <Badge tone={MEMBER_STATUS_TONE[member.status]}>
                {memberStatusLabel(L, member.status)}
              </Badge>
            </div>

            {memberActions(member)}
          </li>
        );
      })}
    </ul>
  );

  /* ---- Variacao cartoes ---- */

  const cardsVariant = (
    <div className="grid gap-3 md:grid-cols-2">
      {data.members.map((member) => {
        const isPlatformAccess = member.accessSource === "platform";
        return (
          <Panel
            key={member.id}
            tone="glass"
            padding="md"
            className={cn("flex flex-col gap-3", isPlatformAccess && "border-accent/40")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={member.name} size={40} />
                <div className="min-w-0">
                  <p className="truncate bloco-control font-medium text-fg">{member.name}</p>
                  <p className="bloco-caption truncate text-fg-muted">{member.email}</p>
                </div>
              </div>
              <Badge tone={MEMBER_STATUS_TONE[member.status]}>
                {memberStatusLabel(L, member.status)}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
                {roleLabel(L, member.role)}
              </Badge>
              {isPlatformAccess ? (
                <Badge tone="accent" icon={<Crown className="h-3 w-3" aria-hidden />}>
                  {t("team.access.platform", "Acesso do dono da plataforma")}
                </Badge>
              ) : (
                <Badge tone="outline">{t("team.access.member", "Membro do consultorio")}</Badge>
              )}
            </div>

            <p className="bloco-micro text-fg-faint">
              {t("team.member.joinedAt", "Entrou em {date}", { date: L.date(member.joinedAt) })}
              {member.phone ? ` · ${member.phone}` : ""}
            </p>

            {isPlatformAccess ? (
              <p className="bloco-micro text-accent-ink">
                {t(
                  "team.member.platformNote",
                  "Este acesso vem do dono da plataforma e nao pode ser rebaixado nem removido aqui.",
                )}
              </p>
            ) : null}

            <div className="border-t border-border pt-3">{memberActions(member)}</div>
          </Panel>
        );
      })}
    </div>
  );

  /* ---- Variacao tabela ---- */

  const tableVariant = (
    <DataTable
      rows={data.members}
      rowKey={(member) => member.id}
      columns={[
        {
          key: "name",
          header: t("team.col.member", "Membro"),
          render: (member) => (
            <div className="flex items-center gap-2">
              <Avatar name={member.name} size={28} />
              <div className="min-w-0">
                <p className="truncate font-medium text-fg">{member.name}</p>
                <p className="bloco-caption truncate text-fg-muted">{member.email}</p>
              </div>
            </div>
          ),
        },
        {
          key: "role",
          header: t("team.col.role", "Papel"),
          render: (member) => (
            <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
              {roleLabel(L, member.role)}
            </Badge>
          ),
        },
        {
          key: "access",
          header: t("team.col.access", "Origem do acesso"),
          render: (member) =>
            member.accessSource === "platform" ? (
              <Badge tone="accent" icon={<Crown className="h-3 w-3" aria-hidden />}>
                {t("team.access.platform", "Acesso do dono da plataforma")}
              </Badge>
            ) : (
              <Badge tone="outline">{t("team.access.member", "Membro do consultorio")}</Badge>
            ),
        },
        {
          key: "status",
          header: t("team.col.status", "Status"),
          render: (member) => (
            <Badge tone={MEMBER_STATUS_TONE[member.status]}>
              {memberStatusLabel(L, member.status)}
            </Badge>
          ),
        },
        {
          key: "joinedAt",
          header: t("team.col.joinedAt", "Entrou em"),
          render: (member) => L.date(member.joinedAt),
        },
        {
          key: "actions",
          header: t("team.col.actions", "Acoes"),
          align: "right",
          render: (member) => memberActions(member),
        },
      ]}
    />
  );

  const content =
    variant === "cards" ? cardsVariant : variant === "table" ? tableVariant : listVariant;

  return (
    <BlockFrame
      connectors={connectors}
      onRequestConnector={onRequestConnector}
      state={state}
      empty={
        <EmptyState
          icon={<UsersRound className="h-5 w-5" aria-hidden />}
          title={t("team.empty.title", "Nenhum membro ainda")}
          description={t(
            "team.empty.description",
            "Convoque a equipe para o consultorio com um convite por link.",
          )}
        />
      }
      className="flex flex-col gap-4"
        recipe={officeTeamRecipe}
        onAction={onAction}
      >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={MOTION}
        className="flex flex-col gap-4"
      >
        {platformMembers.length > 0 ? (
          <Callout tone="accent" icon={<Crown className="h-4 w-4" aria-hidden />}>
            {t(
              "team.callout.platformAccess",
              "O dono da plataforma tem acesso total a este consultorio. O acesso marcado como \"Acesso do dono da plataforma\" nao pode ser rebaixado nem removido pelo dono do consultorio.",
            )}
          </Callout>
        ) : null}

        {header}
        {inviteForm}
        {content}
        {invitesPanel}

        <p className="bloco-micro text-fg-faint">
          <Mail className="mr-1 inline h-3.5 w-3.5" aria-hidden />
          {t(
            "team.footer.invites",
            "Convites pendentes expiram em 7 dias. O token do convite e exibido apenas como hash parcial.",
          )}
        </p>
      </motion.div>

      <ConfirmDialog
        open={confirmando !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmando(null);
        }}
        title={
          membroEmConfirmacao
            ? t("team.confirm.removeTitle", "Remover {name} da equipe", {
                name: membroEmConfirmacao.name,
              })
            : conviteEmConfirmacao
              ? t("team.confirm.revokeTitle", "Revogar o convite de {email}", {
                  email: conviteEmConfirmacao.email,
                })
              : t("team.confirm.genericTitle", "Confirmar acao destrutiva")
        }
        description={
          membroEmConfirmacao
            ? t(
                "team.confirm.removeBody",
                "{name} perde o acesso ao consultorio assim que a remocao for confirmada. Para reverter, convide a pessoa novamente pelo link de convite.",
                { name: membroEmConfirmacao.name },
              )
            : conviteEmConfirmacao
              ? t(
                  "team.confirm.revokeBody",
                  "O link de convite de {email} deixa de valer e o convite pendente e descartado. Para reverter, envie um novo convite por e-mail.",
                  { email: conviteEmConfirmacao.email },
                )
              : t("team.confirm.genericBody", "Esta acao nao pode ser desfeita pela interface.")
        }
        confirmLabel={
          membroEmConfirmacao
            ? t("team.confirm.remove", "Remover {name}", {
                name: primeiroNome(membroEmConfirmacao.name),
              })
            : conviteEmConfirmacao
              ? t("team.confirm.revoke", "Revogar convite")
              : t("team.confirm.confirm", "Confirmar")
        }
        onConfirm={() => {
          if (!confirmando) return;
          void onAction?.(confirmando.acao, confirmando.payload);
        }}
      />
    </BlockFrame>
  );
}

export default OfficeTeam;
