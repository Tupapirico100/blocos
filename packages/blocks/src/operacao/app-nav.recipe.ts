import { defineBlock } from "@blocos/core";

/**
 * app-nav — o shell do programa: marca, navegacao da operacao, area de
 * administracao e a conta (sair).
 */
export const appNavRecipe = defineBlock({
  id: "app-nav",
  name: "Menu do programa",
  domain: "operacao",
  summary:
    "Shell de navegacao: marca, links da operacao, area de administracao e a conta com sair; em tela estreita vira gaveta.",
  origins: [
    "CRM-Nutricionista: src/components/AppNav.tsx",
    "CRM-Nutricionista: src/components/NavLinks.tsx",
  ],
  ports: [
    {
      id: "navigationRepository",
      label: "Repositorio de navegacao",
      contract:
        "Os links que o papel atual pode ver e a rota corrente. Quem decide o que aparece e o banco, nao o bloco.",
      methods: ["linksFor(role): AppNavLink[]", "currentPath(): string"],
      connectors: ["database"],
      mockable: true,
    },
  ],
  actions: [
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
      description: "Sessao e papel de quem navega.",
      ownerOnly: true,
    },
  ],
  rules: [
    "O link da pagina atual recebe aria-current=\"page\".",
    "A area de administracao so aparece para quem o app autorizar; o bloco nao decide papel.",
    "Em tela estreita o menu vira gaveta: o botao informa se esta aberto (aria-expanded) e uma navegacao fecha a gaveta.",
    "A navegacao e por href (funciona sem JavaScript); o bloco nao intercepta o clique.",
    "Nenhum dado de saude (consulta, medida, plano) aparece no menu ou na URL.",
  ],
  variants: [
    {
      id: "sidebar",
      label: "Coluna",
      intent: "Operacao densa, com o menu sempre visivel ao lado do conteudo.",
      tradeoff: "Ocupa largura da tela.",
    },
    {
      id: "topbar",
      label: "Barra",
      intent: "Programa com poucas areas, com o menu no topo.",
      tradeoff: "Limita o numero de links antes de quebrar linha.",
    },
  ],
  defaultVariant: "sidebar",
  states: ["loading", "success", "empty", "error", "forbidden"],
});
