import type { Influencer } from "../types";

// Visual-demo dataset shown when the Supabase database is not connected.
// Lets the whole UI (filters, tabs, cards, modal) be previewed and styled
// without touching any real data. Read-only: edits/favorites don't persist.
// No photo_url: cards fall back to the initials avatar.
const raw = [
  { nome: "Marina Simplifica", seguidores: 4800, categoria_sobre: "Organização / Dicas", engajamento: 4.2, preco_estimado: 250, grupo: "catalogo" as const },
  { nome: "Francine Cagnin", seguidores: 12500, categoria_sobre: "Maternidade / Família", engajamento: 3.8, preco_estimado: 450, grupo: "catalogo" as const },
  { nome: "Avaliando Floripa", seguidores: 32000, categoria_sobre: "Avaliações / Dicas", engajamento: 5.1, preco_estimado: 800, grupo: "catalogo" as const },
  { nome: "Dhe Silva", seguidores: 75000, categoria_sobre: "Casa / Organização", engajamento: 6.5, preco_estimado: 1200, grupo: "catalogo" as const, rede_social: "tiktok" },
  { nome: "Jaque na cozinha", seguidores: 124000, categoria_sobre: "Comida / Culinária", engajamento: 4.8, preco_estimado: 2200, grupo: "catalogo" as const },
  { nome: "Família Maoli", seguidores: 153000, categoria_sobre: "Conteúdo de Família", engajamento: 5.4, preco_estimado: 2800, grupo: "catalogo" as const },
  { nome: "Onde ir BC", seguidores: 112000, categoria_sobre: "Dicas de locais / Turismo", engajamento: 5.2, preco_estimado: 2100, grupo: "catalogo" as const },
  { nome: "Enaldinho", seguidores: 4600000, categoria_sobre: "Entretenimento / Público Jovem", engajamento: 8.4, preco_estimado: 45000, grupo: "catalogo" as const },
  { nome: "Bruna Rotta", seguidores: 1400000, categoria_sobre: "Estilo de vida / Fitness / Viagem", engajamento: 6.9, preco_estimado: 18000, grupo: "catalogo" as const },
  { nome: "Chef Melchert", seguidores: 890000, categoria_sobre: "Gastronomia / Chef de Cozinha", engajamento: 5.7, preco_estimado: 9500, grupo: "catalogo" as const },
  { nome: "Zaratineats", seguidores: 14000, categoria_sobre: "Gastronomia / Comida", engajamento: 4.1, preco_estimado: 450, grupo: "catalogo" as const },
  { nome: "Karol Lunardi", seguidores: 41000, categoria_sobre: "Curitiba", engajamento: 3.5, preco_estimado: 750, grupo: "catalogo" as const },
  { nome: "Virginia Fonseca", seguidores: 48000000, categoria_sobre: "Beleza / Lifestyle", engajamento: 8.2, preco_estimado: 120000, grupo: "concorrentes" as const },
  { nome: "Carlinhos Maia", seguidores: 30000000, categoria_sobre: "Humor / Reality", engajamento: 7.9, preco_estimado: 95000, grupo: "concorrentes" as const },
  { nome: "Jade Picon", seguidores: 22000000, categoria_sobre: "Moda / Atriz", engajamento: 5.4, preco_estimado: 60000, grupo: "concorrentes" as const },
  { nome: "Dani Kniess", seguidores: 12400, categoria_sobre: "Moda / Lifestyle", engajamento: 4.5, preco_estimado: 400, grupo: "casting" as const, media_valor: "R$400,00 (média diária)" },
  { nome: "Mariana Busnardo", seguidores: 15600, categoria_sobre: "Viagem / Gastronomia", engajamento: 5.2, preco_estimado: 250, grupo: "casting" as const, media_valor: "R$200/300 (por 3h - negociável)" },
  { nome: "Helena Heidemann", seguidores: 145000, categoria_sobre: "Empreendedorismo / Carreira", engajamento: 6.3, preco_estimado: 250, grupo: "casting" as const, media_valor: "R$250 / hora" },
  { nome: "Larissa Estrada", seguidores: 94000, categoria_sobre: "Moda / Luxo", engajamento: 4.9, preco_estimado: 150, grupo: "casting" as const, media_valor: "R$150 / hora" },
  { nome: "Kaqui Ferreira", seguidores: 34500, categoria_sobre: "Dicas / Casa", engajamento: 4.0, preco_estimado: 0, grupo: "casting" as const, media_valor: "aguardando", tag_bet: true }
];

export const demoInfluencers: Influencer[] = raw.map((inf, i) => ({
  id: `demo-${i + 1}`,
  nome: inf.nome,
  link_perfil: "https://www.instagram.com/supernova/",
  seguidores: inf.seguidores,
  categoria_sobre: inf.categoria_sobre,
  classificacao: inf.seguidores >= 1000000 ? "Mega" : inf.seguidores >= 100000 ? "Macro" : inf.seguidores >= 10000 ? "Micro" : "Nano",
  engajamento: inf.engajamento,
  preco_estimado: inf.preco_estimado,
  is_favorito: i % 5 === 0,
  updated_at: new Date().toISOString(),
  publico_alvo: "Geral",
  rede_social: (inf as any).rede_social || "instagram",
  foto_url: undefined,
  grupo: inf.grupo,
  media_valor: (inf as any).media_valor,
  tag_bet: !!(inf as any).tag_bet
}));
