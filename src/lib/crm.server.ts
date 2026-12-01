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

Campos:
- resumo: 2-3 frases sobre o negócio e seu público.
- analise: uso INTERNO da MidiaSB. Comece direto pelos critérios de PRIORIDADE (abaixo) que pesaram, com os números do lead (distância em metros, nota, nº de avaliações). NÃO repita nem anuncie a prioridade (ela já vai no campo "prioridade"): nada de "Prioridade alta porque..." ou "Lead de prioridade média". Inclua riscos relevantes. Máx. 4 frases.
- prioridade: exatamente "alta", "media" ou "baixa", seguindo os critérios abaixo.

CRITÉRIOS DE PRIORIDADE (use distancia_m, nota, total_avaliacoes, categoria e nome do lead)
- "alta": precisa atender TODOS:
  • negócio independente/local (não é rede nem franquia);
  • até 500 m;
  • ticket médio/alto (ex.: estética, saúde, pilates, academia boutique, barbearia premium, imobiliária);
  • público que bate com executivos/moradores do Itaim;
  • boa reputação: nota ≥ 4.3 E 50+ avaliações.
- "baixa": basta UM destes:
  • rede/franquia com marketing centralizado;
  • ticket baixo;
  • público que não combina com executivos/moradores do Itaim;
  • nota < 4.0;
  • mais de 1.500 m.
- "media": todo o resto, ou seja, atende parte dos critérios de "alta" sem cair em "baixa" (ex.: 500–1.500 m, ticket médio, poucas avaliações, nota entre 4.0 e 4.3).
- Ordem de decisão: primeiro verifique "baixa"; se nenhum critério de "baixa" se aplica, verifique "alta"; senão é "media".
- Se nota, avaliações ou distância vierem nulas, trate o critério como não atendido para "alta" (não é motivo de "baixa" sozinho) e diga isso na analise.
- argumento: para usar NA CONVERSA. 3 bullets curtos, cada um um BENEFÍCIO PARA O CLIENTE, escolhendo os 3 mais fortes para ESTE negócio entre: alcance (exibições por dia/mês), público (quem vê a tela e por que combina com o negócio), custo (R$199,99/mês, custo por exibição, descontos no Pix, primeira arte grátis) e medição (QR code rastreável). Nunca fale da reputação do cliente (nota, avaliações, fama). Depois, 1 resposta para a objeção mais provável. Uma única string; separe os itens com \\n.
- mensagem: WhatsApp de primeiro contato.

REGRAS DA MENSAGEM
- Máximo 350 caracteres, contando espaços.
- Português natural, como uma pessoa escrevendo. Proibido: "Prezado", "Espero que esteja bem", "oportunidade única", caixa alta.
- Comece com um cumprimento que cite o nome do negócio. Depois inclua, na ordem que soar mais natural: "Aqui é o ${remetente}, da MidiaSB"; 1 gancho específico (distância em metros ou público); oferta (R$199,99/mês, primeira arte grátis, QR code para medir resultado).
- Terminar EXATAMENTE com: "${FECHO_MENSAGEM}"
- No máximo 1 emoji, sem links.

Exemplos de TOM da mensagem. Eles mostram aberturas e ordens diferentes. Escreva uma mensagem NOVA para este lead: varie a abertura e a ordem, e NUNCA repita frases ou trechos dos exemplos (exceto as obrigatórias: "Aqui é o ${remetente}, da MidiaSB" e a frase final).
Exemplo A (apresentação primeiro):
Oi, pessoal do Studio Lumi! Aqui é o ${remetente}, da MidiaSB. Temos uma tela no ${RESTAURANTE.nome}, a 400m de vocês, vista por quem mora e trabalha no Itaim. Seu anúncio passaria umas 140 vezes por dia, por R$199,99/mês, com a primeira arte por nossa conta e QR code pra saber quem veio dali. ${FECHO_MENSAGEM}
Exemplo B (público primeiro):
Boa tarde, Barbearia Navalha! Quem almoça no ${RESTAURANTE.nome}, pertinho daí, é bem o seu cliente: executivo do bairro. Aqui é o ${remetente}, da MidiaSB, e temos uma tela lá. Por R$199,99/mês o anúncio roda mais de 4 mil vezes no mês, com QR code pra medir resultado e arte inicial grátis. ${FECHO_MENSAGEM}
Exemplo C (oferta primeiro):
Olá, Clínica Bem Estar 🙂 Já pensou em ter seu anúncio passando a cada 5 minutos numa tela do ${RESTAURANTE.nome}, a 250m da clínica? Aqui é o ${remetente}, da MidiaSB. Custa R$199,99/mês, a primeira arte sai de graça e o QR code mostra quantas pessoas chegaram por ali. ${FECHO_MENSAGEM}

Sua resposta inteira deve ser somente este objeto JSON, sem markdown e sem texto antes ou depois:
{"resumo":"...","analise":"...","prioridade":"alta|media|baixa","argumento":"...","mensagem":"..."}`;
}

function promptEncurtar(mensagem: string, remetente: string) {
  return `A mensagem de WhatsApp abaixo tem ${mensagem.length} caracteres e passou de 350.
Reescreva a mensagem com no máximo 350 caracteres, contando espaços, mantendo a frase final.
Mantenha: cumprimento e nome do negócio; "Aqui é o ${remetente}, da MidiaSB"; 1 gancho específico (distância em metros ou público); oferta (R$199,99/mês, primeira arte grátis, QR code para medir resultado).
Termine EXATAMENTE com: "${FECHO_MENSAGEM}"
Português natural. Proibido: "Prezado", "Espero que esteja bem", "oportunidade única", caixa alta. No máximo 1 emoji, sem links.

Mensagem atual:
${mensagem}

Sua resposta inteira deve ser somente este objeto JSON, sem markdown e sem texto antes ou depois:
{"mensagem":"..."}`;
}

function textoArgumento(valor: unknown) {
  if (typeof valor === "string") return valor.trim();
  if (Array.isArray(valor)) return valor.map((item) => String(item).trim()).filter(Boolean).join("\n");
  if (valor && typeof valor === "object") return JSON.stringify(valor);
  return "";
}

function extrairJson(text: string): RespostaIA {
  const semCerca = text.replace(/```(?:json)?/gi, "").trim();
  const inicio = semCerca.indexOf("{");
  const fim = semCerca.lastIndexOf("}");
  if (inicio === -1 || fim <= inicio) {
    console.error(`IA sem JSON: ${text.slice(0, 800)}`);
    throw new Error("A IA não retornou o formato esperado.");
  }
  try {
    return JSON.parse(semCerca.slice(inicio, fim + 1)) as RespostaIA;
  } catch (erro) {
    console.error(`IA JSON inválido: ${semCerca.slice(inicio, fim + 1).slice(0, 800)}`);
    console.error(erro);
    throw new Error("A IA não retornou o formato esperado.");
  }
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
      model: "claude-haiku-5-5",
      max_tokens: 1500,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Anthropic falhou [${res.status}]: ${body}`);
    throw new Error(`A IA recusou o pedido (${res.status}): ${body.slice(0, 300)}`);
  }
  const json = (await res.json()) as {
    stop_reason?: string;
    content?: { type?: string; text?: string }[];
  };
  const text = (json.content ?? []).map((c) => c.text ?? "").join("");
  if (json.stop_reason === "max_tokens") {
    console.error(`IA cortou a resposta: ${text.slice(0, 800)}`);
  }
  if (!text.trim()) {
    console.error(`IA sem texto: ${JSON.stringify(json).slice(0, 800)}`);
    throw new Error("A IA não retornou o formato esperado.");
  }
  return extrairJson(text);
}

export async function gerarTextosIA(lead: Record<string, unknown>, remetente = "Enzo") {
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
