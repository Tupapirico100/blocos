import { defineBlock } from "@blocos/core";

/**
 * office-home — o inicio do consultorio: um cartao por area, com uma linha
 * dizendo para que serve.
 */
export const officeHomeRecipe = defineBlock({
  id: "office-home",
  name: "Inicio do consultorio",
  domain: "administracao",
  summary: "Um cartao por area do consultorio ativo, com uma linha explicando para que serve cada uma.",
  origins: ["CRM-Nutricionista: src/app/[locale]/page.tsx"],
  ports: [
    {
      id: "navigationRepository",
      label: "Repositorio de navegacao",
      contract: "As areas que o papel atual pode abrir no consultorio ativo.",
      methods: ["areasFor(role): OfficeHomeArea[]", "office(): { name: string }"],
      connectors: ["database"],
      mockable: true,
    },
  ],
  actions: [
    {
      id: "nav.open",
      title: "Abrir uma area do consultorio",
      description:
        "Use quando o usuario clicar num cartao de area. A navegacao acontece pelo href do proprio link; a acao existe para o app interceptar ou auditar a navegacao.",
      http: { method: "GET", path: "/:area" },
      readOnly: true,
      permissions: ["owner", "nutritionist", "receptionist", "employee", "admin"],
      connectors: ["database"],
      states: ["success", "error"],
    },
  ],
  connectors: [
    {
      id: "database",
      label: "Banco de dados",
      kind: "database",
      description: "Consultorio ativo e papel de quem navega.",
      ownerOnly: true,
    },
  ],
  rules: [
    "A navegacao e por href (funciona sem JavaScript).",
    "O titulo de topo do bloco e h2: a pagina e dona do h1.",
    "A grade usa container query: o cartao nao invade o vizinho quando o painel estreita.",
    "Nenhum dado de saude (consulta, medida, plano) aparece nos cartoes.",
  ],
  variants: [
    {
      id: "cards",
      label: "Cartoes",
      intent: "Panorama das areas, com o nome e uma linha de apoio.",
      tradeoff: "Mostra menos areas por tela.",
    },
    {
      id: "list",
      label: "Lista",
      intent: "Muitos atalhos em uma coluna so.",
      tradeoff: "Perde a leitura em panorama.",
    },
  ],
  defaultVariant: "cards",
  states: ["loading", "success", "empty", "error", "forbidden"],
});
