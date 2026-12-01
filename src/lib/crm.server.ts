import { RESTAURANTE, calcularScore, distanciaMetros } from "./crm";

type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  addressComponents?: { longText?: string; types?: string[] }[];
};

export async function buscarPlaces(termo: string, raio: number) {
  const key = process.env["GOOGLE_PLACES_API_KEY"];
  if (!key) throw new Error("Chave do Google Places não configurada.");
  const out: Place[] = [];
  let pageToken: string | undefined;
  for (let i = 0; i < 3; i++) {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.primaryType,places.primaryTypeDisplayName,places.addressComponents,nextPageToken",
      },
      body: JSON.stringify({
        textQuery: termo,
        languageCode: "pt-BR",
        regionCode: "BR",
        pageSize: 20,
        ...(pageToken ? { pageToken } : {}),
        locationBias: {
          circle: { center: { latitude: RESTAURANTE.lat, longitude: RESTAURANTE.lng }, radius: raio },
        },
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Places falhou [${res.status}]: ${body}`);
      throw new Error(`Google Places recusou a busca (${res.status}). Verifique a chave e se a Places API (New) está ativa.`);
    }
    const json = (await res.json()) as { places?: Place[]; nextPageToken?: string };
    out.push(...(json.places ?? []));
    pageToken = json.nextPageToken;
    if (!pageToken) break;
  }
  return out
    .filter((p) => p.location && p.displayName)
    .map((p) => {
      const lat = p.location!.latitude;
      const lng = p.location!.longitude;
      const distancia_m = distanciaMetros(RESTAURANTE.lat, RESTAURANTE.lng, lat, lng);
      const categoria = p.primaryTypeDisplayName?.text ?? p.primaryType ?? null;
      const bairro =
        p.addressComponents?.find((c) => c.types?.includes("sublocality_level_1") || c.types?.includes("sublocality"))
          ?.longText ?? null;
      return {
        place_id: p.id,
        nome: p.displayName!.text,
        categoria,
        endereco: p.formattedAddress ?? null,
        bairro,
        telefone: p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? null,
        site: p.websiteUri ?? null,
        lat,
        lng,
        distancia_m,
        nota: p.rating ?? null,
        total_avaliacoes: p.userRatingCount ?? null,
        score: calcularScore({
          distancia_m,
          total_avaliacoes: p.userRatingCount ?? null,
          nota: p.rating ?? null,
          categoria: `${p.primaryType ?? ""} ${categoria ?? ""}`,
        }),
      };
    })
    .filter((l) => l.distancia_m <= raio);
}

const LIMITE_MENSAGEM = 350;
const FECHO_MENSAGEM = "Posso te mandar mais detalhes de como funciona?";

type PrioridadeIA = "alta" | "media" | "baixa";

type RespostaIA = {
  resumo?: string;
  analise?: string;
  prioridade?: string;
  argumento?: unknown;
  mensagem?: string;
};

function promptAbordagem(lead: Record<string, unknown>, remetente: string) {
  return `CONTEXTO
- MidiaSB (escrito sem acento) vende anúncio em tela de mídia dentro do restaurante ${RESTAURANTE.nome} (${RESTAURANTE.endereco}), Itaim Bibi.
- Anúncio de 30s, local aberto 12h/dia, no máximo 10 anunciantes: o anúncio passa ao menos a cada 5 min, cerca de 144x/dia, +4.000x/mês.
- Todo anúncio termina com QR code rastreável (incluso na arte).
- Preço: R$199,99/mês no cartão. Pix: 5% off mensal, 10% trimestral, 15% semestral, 20% anual. Primeira arte grátis.
- Público: executivos e moradores do bairro que almoçam e jantam no restaurante.

Lead:
${JSON.stringify(lead, null, 2)}

Remetente: ${remetente}

RETORNE SOMENTE JSON (sem markdown):
- resumo: 2-3 frases sobre o negócio e seu público.
- analise: uso INTERNO da MidiaSB. Vale a pena abordar? O público combina? O ticket comporta R$200/mês? Riscos (rede com marketing centralizado, negócio fraco, longe). Máx. 4 frases.
- prioridade: "alta", "media" ou "baixa".
- argumento: para usar NA CONVERSA. 3 bullets curtos com os ganchos mais fortes para ESTE negócio + 1 resposta para a objeção mais provável. Uma única string, com uma linha por item.
- mensagem: WhatsApp de primeiro contato.

REGRAS DA MENSAGEM
- Máximo 350 caracteres, contando espaços.
- Português natural, como uma pessoa escrevendo. Proibido: "Prezado", "Espero que esteja bem", "oportunidade única", caixa alta.
- Estrutura: cumprimento + nome do negócio; "Aqui é o ${remetente}, da MidiaSB"; 1 gancho específico (distância em metros ou público); oferta (R$199,99/mês, primeira arte grátis, QR code para medir resultado).
- Terminar EXATAMENTE com: "${FECHO_MENSAGEM}"
- No máximo 1 emoji, sem links.

Exemplo de tom (não copiar):
"Oi, tudo bem? Aqui é o Vinicius, da MidiaSB. Temos uma tela de anúncios no restaurante X, a 300m da Barbearia Y, com público do próprio bairro. Seu anúncio passa ~140x por dia, com QR code pra medir resultado, por R$199,99/mês e a primeira arte é por nossa conta. Posso te mandar mais detalhes de como funciona?"`;
}

function promptEncurtar(mensagem: string, remetente: string) {
  return `A mensagem de WhatsApp abaixo tem ${mensagem.length} caracteres e passou de 350.
Reescreva a mensagem com no máximo 350 caracteres, contando espaços, mantendo a frase final.
Mantenha: cumprimento e nome do negócio; "Aqui é o ${remetente}, da MidiaSB"; 1 gancho específico (distância em metros ou público); oferta (R$199,99/mês, primeira arte grátis, QR code para medir resultado).
Termine EXATAMENTE com: "${FECHO_MENSAGEM}"
Português natural. Proibido: "Prezado", "Espero que esteja bem", "oportunidade única", caixa alta. No máximo 1 emoji, sem links.
RETORNE SOMENTE JSON: {"mensagem":"..."}

Mensagem atual:
${mensagem}`;
}

function textoArgumento(valor: unknown) {
  if (typeof valor === "string") return valor.trim();
  if (Array.isArray(valor)) return valor.map((item) => String(item).trim()).filter(Boolean).join("\n");
  if (valor && typeof valor === "object") return JSON.stringify(valor);
  return "";
}

function prioridadeValida(valor: string | undefined): PrioridadeIA {
  const normalizada = (valor ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalizada === "alta" || normalizada === "media" || normalizada === "baixa") return normalizada;
  throw new Error("A IA não retornou uma prioridade válida (alta, media ou baixa).");
}

async function chamarAnthropic(prompt: string): Promise<RespostaIA> {
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) throw new Error("Chave da Anthropic não configurada.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 1200,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Anthropic falhou [${res.status}]: ${body}`);
    throw new Error(`A IA recusou o pedido (${res.status}): ${body.slice(0, 300)}`);
  }
  const json = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = json.content?.find((c) => c.type === "text")?.text ?? "";
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("A IA não retornou o formato esperado.");
  try {
    return JSON.parse(match[0]) as RespostaIA;
  } catch {
    throw new Error("A IA não retornou o formato esperado.");
  }
}

export async function gerarTextosIA(lead: Record<string, unknown>, remetente = "Vinicius") {
  const parsed = await chamarAnthropic(promptAbordagem(lead, remetente));
  let mensagem = (parsed.mensagem ?? "").trim();
  if (mensagem.length > LIMITE_MENSAGEM) {
    const retry = await chamarAnthropic(promptEncurtar(mensagem, remetente));
    mensagem = (retry.mensagem ?? "").trim();
  }
  if (mensagem.length > LIMITE_MENSAGEM) {
    throw new Error("Mensagem passou de 350 caracteres, gere de novo.");
  }
  return {
    resumo_ia: (parsed.resumo ?? "").trim(),
    analise_ia: (parsed.analise ?? "").trim(),
    prioridade_ia: prioridadeValida(parsed.prioridade),
    argumento_ia: textoArgumento(parsed.argumento),
    mensagem_whatsapp: mensagem,
  };
}
