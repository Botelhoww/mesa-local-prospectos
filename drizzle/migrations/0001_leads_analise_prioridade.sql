ALTER TABLE public.leads
  ADD COLUMN analise_ia text,
  ADD COLUMN prioridade_ia text;

ALTER TABLE public.leads
  ADD CONSTRAINT leads_prioridade_ia_check
  CHECK (prioridade_ia IS NULL OR prioridade_ia IN ('alta', 'media', 'baixa'));
