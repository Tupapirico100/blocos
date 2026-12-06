import { defineBlock } from "@blocos/core";

/**
 * office-switcher — a escolha do consultorio ativo, com o papel e a origem do
 * acesso de cada um.
 */
export const officeSwitcherRecipe = defineBlock({
  id: "office-switcher",
  name: "Escolha do consultorio",
  domain: "administracao",
  summary:
    "Lista dos consultorios de que a pessoa e membro, com papel e origem do acesso (membro ou plataforma), e a saida da sessao.",
  origins: ["CRM-Nutricionista: src/app/[locale]/consultorios/page.tsx"],
  ports: [
    {
      id: "officesRepository",
      label: "Repositorio de consultorios",
      contract: "Os consultorios de que a pessoa e membro, com papel e origem do acesso.",
      methods: ["listMine(userId): Office[]", "switch(officeId): void"],
      connectors: ["database"],
      mockable: true,
    },
  ],
  actions: [
    {
      id: "office.switch",
      title: "Trocar de consultorio",
      description: "Use quando o usuario escolher um consultorio da lista. Passa a ser o consultorio ativo da sessao.",
      http: { method: "POST", path: "/offices/:officeId/switch" },
      permissions: ["owner", "nutritionist", "receptionist", "employee", "admin"],
      connectors: ["database"],
      states: ["success", "error", "forbidden"],
    },
    {
      id: "auth.signOut",
      title: "Sair da sessao",
      description: "Use quando o usuario clicar em 'Sair'. Encerra a sessao do programa.",
      http: { method: "POST", path: "/auth/sign-out" },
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
      description: "Membros, consultorios e sessao.",
      ownerOnly: true,
    },
  ],
  rules: [
    "A origem do acesso e visivel: o dono precisa ver que o administrador da plataforma esta na equipe dele.",
    "O papel e o rotulo sao do app (o glossario e dele); o bloco nao traduz papel.",
    "O titulo de topo do bloco e h2: a pagina e dona do h1.",
    "Nenhum dado de saude (consulta, medida, plano) aparece nesta tela.",
  ],
  variants: [
    {
      id: "cards",
      label: "Cartoes",
      intent: "Poucos consultorios, com espaco para explicar a origem do acesso.",
      tradeoff: "Mostra menos consultorios por tela.",
    },
    {
      id: "list",
      label: "Lista",
      intent: "Muitos consultorios em uma coluna so.",
      tradeoff: "Perde a leitura em panorama.",
    },
  ],
  defaultVariant: "cards",
  states: ["loading", "success", "empty", "error", "forbidden"],
});
