import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { ReactNode } from "react";
import { ArrowLeft, Copy, Loader2, MessageCircle, Sparkles, Phone, Globe, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { gerarAbordagem } from "@/lib/crm.functions";
import { MENSAGEM_MAX, STATUS, STATUS_LABEL, TIPOS_INTERACAO, TIPO_LABEL, formatDist, linkWhatsApp, type Status } from "@/lib/crm";
import { PrioridadeBadge, ScoreBadge } from "@/components/crm/badges";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/leads/$id")({
  head: () => ({ meta: [{ title: "Lead — MidiaSB Prospecção" }, { name: "description", content: "Consulte o negócio, a abordagem comercial e o histórico de contatos na MidiaSB." }, { property: "og:title", content: "Lead — MidiaSB Prospecção" }, { property: "og:description", content: "Consulte o negócio, a abordagem comercial e o histórico de contatos na MidiaSB." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Detalhe,
});

function BlocoIA({ titulo, extra, className, children }: { titulo: string; extra?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("border-t py-4", className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</h3>
        {extra}
      </div>
      {children}
    </div>
  );
}

function Detalhe() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const gerar = useServerFn(gerarAbordagem);
  const lead = useQuery({
    queryKey: ["leads", "detalhe", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("leads").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });
  const interacoes = useQuery({
    queryKey: ["interacoes", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("interacoes").select("*").eq("lead_id", id).order("data", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const [obs, setObs] = useState("");
  const [follow, setFollow] = useState("");
  const [tipo, setTipo] = useState<(typeof TIPOS_INTERACAO)[number]>("whatsapp");
  const [desc, setDesc] = useState("");
  useEffect(() => {
    if (lead.data) { setObs(lead.data.observacoes ?? ""); setFollow(lead.data.proximo_followup ?? ""); }
  }, [lead.data]);
  // Só ressincroniza quando a mensagem salva muda (ex.: "Gerar de novo"),
  // para não apagar edições ao salvar status/observações.
  const [msg, setMsg] = useState("");
  const msgSalva = lead.data?.mensagem_whatsapp ?? "";
  useEffect(() => { setMsg(msgSalva); }, [msgSalva]);

  const salvarMsg = useMutation({
    mutationFn: async (texto: string) => {
      const { error } = await supabase.from("leads").update({ mensagem_whatsapp: texto.trim() || null }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Mensagem salva"); qc.invalidateQueries({ queryKey: ["leads"] }); },
    onError: () => toast.error("Erro ao salvar mensagem"),
  });

  const salvar = useMutation({
    mutationFn: async (patch: { status?: Status; observacoes?: string; proximo_followup?: string | null }) => {
      const { error } = await supabase.from("leads").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Salvo"); qc.invalidateQueries({ queryKey: ["leads"] }); },
    onError: () => toast.error("Erro ao salvar"),
  });
  const ia = useMutation({
    mutationFn: () => gerar({ data: { lead_id: id } }),
    onSuccess: () => { toast.success("Abordagem gerada"); qc.invalidateQueries({ queryKey: ["leads", "detalhe", id] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Falha ao gerar"),
  });
  const registrar = useMutation({
    mutationFn: async () => {
      const agora = new Date().toISOString();
      const { error } = await supabase.from("interacoes").insert({ lead_id: id, tipo, descricao: desc || null, data: agora });
      if (error) throw error;
      const st = lead.data?.status === "novo" ? { status: "contatado" as const } : {};
      await supabase.from("leads").update({ ultimo_contato: agora, ...st }).eq("id", id);
    },
    onSuccess: () => {
      setDesc("");
      qc.invalidateQueries({ queryKey: ["interacoes", id] });
      qc.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: () => toast.error("Erro ao registrar"),
  });

  if (lead.isLoading) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!lead.data) return <p>Lead não encontrado. <Link to="/leads" className="font-semibold underline decoration-primary decoration-2 underline-offset-4">Voltar</Link></p>;
  const l = lead.data;
  const wa = linkWhatsApp(l.telefone, msg.trim() || null);
  const temIA = Boolean(l.resumo_ia || l.analise_ia || l.argumento_ia || l.mensagem_whatsapp);
  const msgAlterada = msg !== (l.mensagem_whatsapp ?? "");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/leads" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Leads</Link>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold break-words ">{l.nome}</h1>
          <p className="text-sm text-muted-foreground">{l.categoria} · {formatDist(l.distancia_m)} · {l.nota ?? "—"} ★ ({l.total_avaliacoes ?? 0})</p>
        </div>
        <ScoreBadge score={l.score} />
      </div>

      <div className="grid items-start gap-x-8 gap-y-6 lg:grid-cols-2">
      <section className="space-y-4 border-t pt-5">
        <Select value={l.status} onValueChange={(v) => salvar.mutate({ status: v as Status })}>
          <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>{STATUS.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
        </Select>
        <p className="text-sm">{l.endereco}</p>
        <div className="flex flex-wrap gap-2 text-sm">
          {l.telefone && <a href={`tel:${l.telefone}`} className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5"><Phone className="h-4 w-4" />{l.telefone}</a>}
          {l.site && <a href={l.site} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1.5"><Globe className="h-4 w-4" />Site</a>}
        </div>
        {l.lat != null && l.lng != null && (
          <iframe title="Mapa" className="h-56 w-full rounded-lg border" loading="lazy"
            src={`https://www.google.com/maps?q=${l.lat},${l.lng}&z=16&output=embed`} />
        )}
      </section>

      <section className="space-y-4 border-t pt-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Abordagem</h2>
          <Button size="sm" onClick={() => ia.mutate()} disabled={ia.isPending}>
            {ia.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {l.mensagem_whatsapp ? "Gerar de novo" : "Gerar abordagem"}
          </Button>
        </div>
        {!temIA && (
          <p className="text-sm text-muted-foreground">Gere a abordagem para ver resumo, análise, argumento e mensagem.</p>
        )}
        {l.resumo_ia && (
          <BlocoIA titulo="Resumo">
            <p className="whitespace-pre-wrap text-sm">{l.resumo_ia}</p>
          </BlocoIA>
        )}
        {(l.analise_ia || l.prioridade_ia) && (
          <BlocoIA titulo="Análise interna" extra={<PrioridadeBadge prioridade={l.prioridade_ia} />}>
            {l.analise_ia && <p className="whitespace-pre-wrap text-sm">{l.analise_ia}</p>}
          </BlocoIA>
        )}
        {l.argumento_ia && (
          <BlocoIA titulo="Argumento de venda">
            <p className="whitespace-pre-wrap text-sm">{l.argumento_ia}</p>
          </BlocoIA>
        )}
        {temIA && (
          <BlocoIA
            titulo="Mensagem WhatsApp"
            className="bg-accent"
            extra={
              <span className={cn("text-xs font-semibold tabular-nums", msg.length > MENSAGEM_MAX ? "text-destructive" : "text-muted-foreground")}>
                {msg.length}/{MENSAGEM_MAX}
              </span>
            }
          >
            <Textarea
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              rows={6}
              className="bg-background"
              aria-label="Mensagem WhatsApp"
              aria-invalid={msg.length > MENSAGEM_MAX}
            />
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button variant="outline" size="sm" disabled={!msg.trim()} onClick={() => { navigator.clipboard.writeText(msg); toast.success("Copiado"); }}>
                <Copy className="h-4 w-4" /> Copiar
              </Button>
              {wa ? (
                <Button size="sm" asChild><a href={wa} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Abrir WhatsApp</a></Button>
              ) : <Button size="sm" disabled>Sem telefone</Button>}
              <Button
                variant="secondary"
                size="sm"
                disabled={!msgAlterada || salvarMsg.isPending}
                onClick={() => salvarMsg.mutate(msg)}
              >
                {salvarMsg.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Salvar mensagem
              </Button>
            </div>
          </BlocoIA>
        )}
      </section>

      <section className="space-y-4 border-t pt-5">
        <h2 className="font-bold">Observações e follow-up</h2>
        <Textarea value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Anotações sobre o lead" aria-label="Observações" />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input type="date" value={follow} onChange={(e) => setFollow(e.target.value)} aria-label="Próximo follow-up" />
          <Button onClick={() => salvar.mutate({ observacoes: obs, proximo_followup: follow || null })}>Salvar</Button>
        </div>
      </section>

      <section className="space-y-4 border-t pt-5">
        <h2 className="font-bold">Interações</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
          <Select value={tipo} onValueChange={(v) => setTipo(v as typeof tipo)}>
            <SelectTrigger className="w-full" aria-label="Tipo"><SelectValue /></SelectTrigger>
            <SelectContent>{TIPOS_INTERACAO.map((t) => <SelectItem key={t} value={t}>{TIPO_LABEL[t]}</SelectItem>)}</SelectContent>
          </Select>
          <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="O que aconteceu?" aria-label="Descrição" />
          <Button className="sm:col-span-2" onClick={() => registrar.mutate()} disabled={registrar.isPending}>Registrar</Button>
        </div>
        <ul className="divide-y">
          {(interacoes.data ?? []).map((i) => (
            <li key={i.id} className="py-2 text-sm">
              <span className="font-semibold">{TIPO_LABEL[i.tipo]}</span>{" "}
              <span className="text-muted-foreground">{new Date(i.data).toLocaleString("pt-BR")}</span>
              {i.descricao && <p>{i.descricao}</p>}
            </li>
          ))}
          {interacoes.data?.length === 0 && <li className="py-2 text-sm text-muted-foreground">Nenhuma interação ainda.</li>}
        </ul>
      </section>
      </div>
    </div>
  );
}
