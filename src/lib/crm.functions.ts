import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buscarPlaces, gerarTextosIA } from "./crm.server";

export const buscarLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ termo: z.string().trim().min(2).max(80), raio: z.number().int().min(100).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const leads = await buscarPlaces(data.termo, data.raio);
    const ids = leads.map((l) => l.place_id);
    let existentes = new Set<string>();
    if (ids.length) {
      const { data: rows, error } = await context.supabase.from("leads").select("place_id").in("place_id", ids);
      if (error) throw new Error(error.message);
      existentes = new Set((rows ?? []).map((r) => r.place_id));
    }
    if (leads.length) {
      // Só colunas de dados do Google: status, observações e textos da IA ficam intactos.
      const { error } = await context.supabase.from("leads").upsert(leads, { onConflict: "place_id" });
      if (error) throw new Error(error.message);
    }
    await context.supabase.from("buscas").insert({ termo: data.termo, raio_m: data.raio, total_encontrado: leads.length });
    const novos = leads.filter((l) => !existentes.has(l.place_id)).length;
    return { total: leads.length, novos, existentes: leads.length - novos };
  });

export const gerarAbordagem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ lead_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: lead, error } = await context.supabase
      .from("leads")
      .select("nome,categoria,endereco,bairro,site,distancia_m,nota,total_avaliacoes")
      .eq("id", data.lead_id)
      .single();
    if (error || !lead) throw new Error("Lead não encontrado.");
    const textos = await gerarTextosIA(lead);
    const { error: upErr } = await context.supabase
      .from("leads")
      .update({
        resumo_ia: textos.resumo_ia,
        analise_ia: textos.analise_ia,
        prioridade_ia: textos.prioridade_ia,
        argumento_ia: textos.argumento_ia,
        mensagem_whatsapp: textos.mensagem_whatsapp,
      })
      .eq("id", data.lead_id);
    if (upErr) throw new Error(upErr.message);
    return textos;
  });
