/**
 * Gestao de etiquetas e regras — extraido de:
 *  - CRM-HOF: src/app/[locale]/tags/page.tsx (dono cria etiqueta e regra)
 *  - CRM-Nutricionista: src/app/[locale]/etiquetas/page.tsx (cor, contagem, edicao, apagar)
 *
 * O bloco e apresentacional: recebe "data" ja resolvido e devolve "onAction".
 */
import { defineBlock } from "@blocos/core";

export const tagsManagerRecipe = defineBlock({
  id: "tags-manager",
  name: "Gestao de etiquetas",
  domain: "clinico",
  summary:
    "Etiquetas do consultorio com cor, contagem de pacientes e permissao de saida, mais as regras que aplicam uma etiqueta sozinha quando um evento acontece.",
  origins: [
    "CRM-HOF: src/app/[locale]/tags/page.tsx",
    "CRM-Nutricionista: src/app/[locale]/etiquetas/page.tsx",
  ],
  ports: [
    {
      id: "tagsRepository",
      label: "Repositorio de etiquetas",
      contract:
        "Etiquetas do consultorio com nome, cor, contagem de pacientes e permissao de saida. Criar, renomear, trocar cor, apagar e marcar pode-sair.",
      methods: [
        "list(): TagSummary[]",
        "create(input: { name, color?, canLeaveClinic? }): TagSummary",
        "update(id, input: { name, color? }): TagSummary",
        "remove(id): void",
        "setCanLeaveClinic(id, canLeaveClinic): TagSummary",
      ],
      connectors: ["database"],
      mockable: true,
    },
    {
      id: "tagRulesRepository",
      label: "Repositorio de regras de etiqueta",
      contract:
        "Regras que aplicam uma etiqueta quando um evento acontece. A regra aplica a etiqueta uma vez por evento.",
      methods: [
        "list(): TagRule[]",
        "create(input: { eventType, tagId }): TagRule",
        "eventTypes(): TagEventOption[]",
      ],
      connectors: ["database"],
      mockable: true,
    },
  ],
  actions: [
    {
      id: "tag.create",
      title: "Criar etiqueta",
      description:
        "Use quando o usuario quiser criar uma etiqueta nova do consultorio. A etiqueta classifica o paciente: o nome nunca carrega dado de saude.",
      http: { method: "POST", path: "/tags" },
      permissions: ["owner", "nutritionist", "receptionist"],
      connectors: ["database"],
      states: ["success", "error"],
    },
    {
      id: "tag.update",
      title: "Editar etiqueta",
      description:
        "Use para renomear a etiqueta ou trocar a cor. Nao apaga a etiqueta nem o historico dos pacientes que a usam.",
      http: { method: "PATCH", path: "/tags/:id" },
      permissions: ["owner", "nutritionist", "receptionist"],
      connectors: ["database"],
      states: ["success", "error"],
    },
    {
      id: "tag.delete",
      title: "Apagar etiqueta",
      description:
        "Use para remover a etiqueta do consultorio. E destrutiva: a etiqueta sai de todos os pacientes que a usam e a interface nao desfaz.",
      http: { method: "DELETE", path: "/tags/:id" },
      permissions: ["owner", "nutritionist", "receptionist"],
      connectors: ["database"],
      states: ["success", "error"],
    },
    {
      id: "tag.toggle",
      title: "Permitir saida da etiqueta",
      description:
        "Use quando o dono permitir (ou revogar) que a etiqueta saia do consultorio. O guard de dado de saude roda no momento do envio: renomear depois pode invalidar a permissao.",
      http: { method: "PATCH", path: "/tags/:id/can-leave-clinic" },
      permissions: ["owner"],
      connectors: ["database"],
      states: ["success", "error"],
    },
    {
      id: "rule.create",
      title: "Criar regra de etiqueta",
      description:
        "Use quando o dono quiser que uma etiqueta seja aplicada sozinha quando um evento acontecer (ex.: consulta atendida). A regra aplica a etiqueta uma vez por evento.",
      http: { method: "POST", path: "/tag-rules" },
      permissions: ["owner"],
      connectors: ["database"],
      states: ["success", "error"],
    },
    {
      id: "tag.open",
      title: "Ver pacientes da etiqueta",
      description:
        "Use quando o usuario quiser abrir a lista de pacientes que tem a etiqueta. Somente leitura; nao leva dado de saude para a URL.",
      http: { method: "GET", path: "/pacientes?etiqueta=:id" },
      readOnly: true,
      permissions: ["owner", "nutritionist", "receptionist"],
      connectors: ["database"],
      states: ["success", "error"],
    },
  ],
  connectors: [
    {
      id: "database",
      label: "Banco de dados",
      kind: "database",
      description: "Postgres do programa, provisionado pelo dono da plataforma.",
      ownerOnly: true,
    },
  ],
  rules: [
    "Etiqueta e operacional (VIP, Indicacao, Pacote trimestral): o nome nunca carrega diagnostico, medida, plano alimentar ou preco.",
    "No CRM-HOF a gestao de etiquetas e regras e do dono; no CRM-Nutricionista a recepcao e a nutricionista tambem operam as etiquetas. O bloco recebe canManage ja resolvido pelo host.",
    "Uma etiqueta so sai do consultorio com permissao do dono, e o guard de dado de saude roda no momento do envio, nao no momento da criacao.",
    "A regra aplica a etiqueta uma vez por evento: a idempotencia e do banco, nao da interface.",
    "O agente nao le nem grava etiqueta.",
    "Etiqueta nunca vai para a Meta (fila de eventos), nem para log, nem para URL.",
    "Apagar etiqueta tira a etiqueta de todos os pacientes: e destrutiva e sempre passa por confirmacao.",
  ],
  defaultVariant: "table",
  variants: [
    {
      id: "table",
      label: "Tabela",
      intent: "Lista densa para conferir nome, contagem de pacientes e permissao de saida de todas as etiquetas.",
      tradeoff: "Consome mais largura de tela.",
    },
    {
      id: "cards",
      label: "Cartoes",
      intent: "Ler etiqueta a etiqueta, com o chip de cor e as acoes de cada etiqueta em destaque.",
      tradeoff: "Mostra menos etiquetas por tela.",
    },
  ],
  emptyAction: { id: "tag.create", label: "Criar etiqueta" },
  states: ["loading", "success", "empty", "error", "forbidden"],
});
