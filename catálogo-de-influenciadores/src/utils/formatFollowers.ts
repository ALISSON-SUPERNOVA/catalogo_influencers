// Contagem de seguidores por extenso em pt-BR: "56,5 milhões", "1 milhão", "450 mil", "950".
// `precise` acrescenta uma casa decimal (usado no modal de detalhes).
export function formatFollowers(num: number, precise = false): string {
  const round = (value: number, decimals: number) => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
  };
  const format = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

  // 999.500+ já arredondaria para "1.000 mil", então entra na faixa dos milhões.
  if (num >= 999_500) {
    // Arredonda antes de escolher singular/plural, para o texto e a unidade concordarem.
    const millions = round(num / 1_000_000, precise ? 2 : 1);
    return `${format(millions)} ${millions >= 2 ? "milhões" : "milhão"}`;
  }
  if (num >= 1000) {
    return `${format(round(num / 1000, precise ? 1 : 0))} mil`;
  }
  return format(num);
}
