// Regras de negócio puras (usadas no servidor e no navegador).
export const RESTAURANTE = {
  nome: "Encontro Paulistano",
  endereco: "Av. Cidade Jardim, 433 - Itaim Bibi, São Paulo",
  lat: -23.5853,
  lng: -46.6792,
};
export const PRECO_MENSAL = 200;
export const RAIO_MAX_M = 2000;

export const STATUS = ["novo", "contatado", "respondeu", "reuniao", "fechado", "perdido"] as const;
export type Status = (typeof STATUS)[number];
export const STATUS_LABEL: Record<Status, string> = {
  novo: "Novo",
  contatado: "Contatado",
  respondeu: "Respondeu",
  reuniao: "Reunião",
  fechado: "Fechado",
  perdido: "Perdido",
};
export const PRIORIDADES = ["alta", "media", "baixa"] as const;
export type Prioridade = (typeof PRIORIDADES)[number];
export const PRIORIDADE_LABEL: Record<Prioridade, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};
export function isPrioridade(v: unknown): v is Prioridade {
  return typeof v === "string" && (PRIORIDADES as readonly string[]).includes(v);
}
export const MENSAGEM_MAX = 350;

export const TIPOS_INTERACAO =["whatsapp", "ligacao", "visita", "email"] as const;
export const TIPO_LABEL: Record<(typeof TIPOS_INTERACAO)[number], string> = {
  whatsapp: "WhatsApp",
  ligacao: "Ligação",
  visita: "Visita",
  email: "E-mail",
};

export const CATEGORIAS_SUGERIDAS = [
  "salão de beleza",
  "academia",
  "pet shop",
  "clínica estética",
  "imobiliária",
  "barbearia",
  "clínica odontológica",
  "estúdio de pilates",
  "escola de idiomas",
  "loja de roupas",
];

export function distanciaMetros(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

const FIT_LOCAL = [
  "beauty", "salon", "hair", "barber", "nail", "spa", "gym", "fitness", "pilates", "yoga",
  "pet", "veterinar", "dentist", "dental", "clinic", "medical", "doctor", "physiotherap",
  "real_estate", "school", "language", "clothing", "store", "boutique", "florist", "bakery",
  "salão", "beleza", "academia", "clínica", "estética", "imobili", "odonto", "barbearia",
];

export function fitCategoria(categoria: string | null | undefined): number {
  if (!categoria) return 0.5;
  const c = categoria.toLowerCase();
  return FIT_LOCAL.some((k) => c.includes(k)) ? 1 : 0.4;
}

/** Score 0-100: proximidade 40%, nº de avaliações 30%, nota 15%, fit da categoria 15%. */
export function calcularScore(input: {
  distancia_m: number;
  total_avaliacoes: number | null;
  nota: number | null;
  categoria: string | null;
}): number {
  const prox = Math.max(0, 1 - input.distancia_m / RAIO_MAX_M);
  const n = input.total_avaliacoes ?? 0;
  const aval = Math.min(1, Math.log10(n + 1) / Math.log10(501));
  const nota = input.nota == null ? 0.5 : Math.min(1, Math.max(0, input.nota / 5));
  const fit = fitCategoria(input.categoria);
  return Math.round(prox * 40 + aval * 30 + nota * 15 + fit * 15);
}

export function linkWhatsApp(telefone: string | null, texto: string | null): string | null {
  if (!telefone) return null;
  let d = telefone.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("55")) d = "55" + d;
  return `https://wa.me/${d}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

export function formatDist(m: number | null): string {
  if (m == null) return "—";
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
