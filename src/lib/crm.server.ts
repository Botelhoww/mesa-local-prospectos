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

export async function gerarTextosIA(lead: Record<string, unknown>) {
  const key = process.env["ANTHROPIC_API_KEY"];
  if (!key) throw new Error("Chave da Anthropic não configurada.");
  const prompt = `Você é um vendedor consultivo de mídia local em São Paulo.
Vendemos anúncio em um totem digital dentro do restaurante ${RESTAURANTE.nome} (${RESTAURANTE.endereco}), por R$200/mês. Público: executivos e moradores do Itaim Bibi que almoçam e jantam lá.

Lead:
${JSON.stringify(lead, null, 2)}

Responda SOMENTE com JSON válido, sem markdown, no formato:
{"resumo": "2-3 frases sobre o negócio e seu público", "argumento": "argumento de venda personalizado citando a proximidade (distância em metros), o perfil do público do restaurante e o custo baixo comparado a panfletos e anúncios no Instagram", "mensagem": "mensagem de WhatsApp curta (máx. 4 frases), informal e educada, com o nome do negócio, sem parecer spam, sem emojis em excesso, terminando com uma pergunta leve"}`;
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
  const parsed = JSON.parse(match[0]) as { resumo?: string; argumento?: string; mensagem?: string };
  return {
    resumo_ia: parsed.resumo ?? "",
    argumento_ia: parsed.argumento ?? "",
    mensagem_whatsapp: parsed.mensagem ?? "",
  };
}
