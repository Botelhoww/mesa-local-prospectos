# Mesa Local Prospectos

Crie um CRM de prospecção de anunciantes para um totem de mídia digital instalado em um restaurante no Itaim Bibi, São Paulo. Use Supabase (auth, banco e Edge Functions). Interface em português.

CONTEXTO DO NEGÓCIO
Vendemos espaço de anúncio em um totem dentro do restaurante Encontro Paulistano, endereço Av. Cidade Jardim, 433, coordenadas latitude -23.2357826 e longitude -45.8804758. Plano: R$200/mês. Público-alvo: negócios locais num raio de até 2 km.

BANCO (Supabase)
Tabela leads:
- id uuid pk, place_id text unique, nome, categoria, endereco, bairro, telefone, site, instagram (nullable)
- lat, lng, distancia_m int
- nota numeric, total_avaliacoes int
- score int (0-100)
- status enum: novo, contatado, respondeu, reuniao, fechado, perdido
- resumo_ia text, argumento_ia text, mensagem_whatsapp text
- observacoes text, ultimo_contato timestamptz, proximo_followup date
- created_at, updated_at
Tabela interacoes: id, lead_id fk, tipo (whatsapp, ligacao, visita, email), descricao, data.
Tabela buscas: id, termo, raio_m, total_encontrado, created_at.
Ative RLS: apenas usuários autenticados leem/escrevem.

EDGE FUNCTION 1: buscar-leads
- Recebe termo (ex: "salão de beleza", "academia", "pet shop", "clínica estética", "imobiliária") e raio.
- Chama Google Places API (New) Text Search com locationBias no ponto do restaurante. Chave em secret GOOGLE_PLACES_API_KEY.
- Pagina resultados, calcula distância, faz upsert por place_id (não sobrescreve status/observações de leads existentes).
- Calcula score: proximidade (40%), nº de avaliações (30%), nota (15%), categoria com fit local (15%).

EDGE FUNCTION 2: gerar-abordagem
- Recebe lead_id, chama LLM (secret ANTHROPIC_API_KEY, modelo claude-sonnet-5-5).
- Gera: resumo do negócio, argumento de venda personalizado (proximidade, público do restaurante, custo baixo vs. panfleto/Instagram ads), e mensagem curta de WhatsApp, informal e educada, sem parecer spam.
- Salva nos campos *_ia do lead.

TELAS
1. Buscar: campo de termo + chips de categorias sugeridas + slider de raio. Botão buscar. Mostra quantos novos/já existentes.
2. Leads: tabela com filtros (status, categoria, score, distância), ordenação por score. 
3. Funil: kanban por status com drag and drop.
4. Detalhe do lead: dados, mapa, botão "Gerar abordagem", mensagem com botão copiar e botão "Abrir WhatsApp" (link wa.me com texto pré-preenchido), histórico de interações, campo de observações e follow-up.
5. Dashboard: total por status, taxa de conversão, follow-ups de hoje.

Design limpo, responsivo (vamos usar muito no celular).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/813613c1-b925-482c-b212-1a66fe6c0e21).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
