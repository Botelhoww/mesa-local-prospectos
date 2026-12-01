CREATE TYPE public.lead_status AS ENUM ('novo','contatado','respondeu','reuniao','fechado','perdido');
CREATE TYPE public.interacao_tipo AS ENUM ('whatsapp','ligacao','visita','email');

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id text UNIQUE NOT NULL,
  nome text NOT NULL,
  categoria text, endereco text, bairro text, telefone text, site text, instagram text,
  lat double precision, lng double precision, distancia_m int,
  nota numeric, total_avaliacoes int,
  score int NOT NULL DEFAULT 0,
  status public.lead_status NOT NULL DEFAULT 'novo',
  resumo_ia text, argumento_ia text, mensagem_whatsapp text,
  observacoes text, ultimo_contato timestamptz, proximo_followup date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leads_status_idx ON public.leads(status);
CREATE INDEX leads_score_idx ON public.leads(score DESC);
CREATE INDEX leads_followup_idx ON public.leads(proximo_followup);

CREATE TABLE public.interacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  tipo public.interacao_tipo NOT NULL,
  descricao text,
  data timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX interacoes_lead_idx ON public.interacoes(lead_id, data DESC);

CREATE TABLE public.buscas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  termo text NOT NULL,
  raio_m int NOT NULL,
  total_encontrado int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads, public.interacoes, public.buscas TO authenticated;
GRANT ALL ON public.leads, public.interacoes, public.buscas TO service_role;

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buscas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Autenticados gerenciam leads" ON public.leads FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Autenticados gerenciam interacoes" ON public.interacoes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Autenticados gerenciam buscas" ON public.buscas FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER leads_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();