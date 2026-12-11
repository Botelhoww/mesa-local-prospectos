import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowRight, CalendarClock, Check, CircleDollarSign, Search, Target, TrendingUp, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PRECO_MENSAL, STATUS, STATUS_LABEL } from "@/lib/crm";
import { StatusBadge, ScoreBadge } from "@/components/crm/badges";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Painel — MidiaSB Prospecção" }, { name: "description", content: "Acompanhe conversão, receita e follow-ups da prospecção MidiaSB." }, { property: "og:title", content: "Painel — MidiaSB Prospecção" }, { property: "og:description", content: "Visão comercial dos anunciantes e próximos contatos da MidiaSB." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Dashboard() {
  const { data: leads = [], isLoading, isError } = useQuery({
    queryKey: ["leads", "resumo"],
    queryFn: async () => {
      const { data, error } = await supabase.from("leads").select("id,nome,status,score,proximo_followup,categoria");
      if (error) throw error;
      return data;
    },
  });
  const hoje = hojeISO();
  const cont = Object.fromEntries(STATUS.map((s) => [s, leads.filter((l) => l.status === s).length]));
  const contatados = leads.filter((l) => l.status !== "novo").length;
  const fechados = cont["fechado"] ?? 0;
  const taxa = contatados ? Math.round((fechados / contatados) * 100) : 0;
  const followups = leads.filter((l) => l.proximo_followup && l.proximo_followup <= hoje && l.status !== "fechado" && l.status !== "perdido").sort((a, b) => (a.proximo_followup ?? "").localeCompare(b.proximo_followup ?? ""));
  const max = Math.max(1, ...Object.values(cont));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground"><span className="h-px w-5 bg-primary" />VISÃO GERAL</div><h1 className="text-3xl font-bold">Painel comercial</h1><p className="mt-2 text-sm text-muted-foreground">{isLoading ? "Carregando…" : `${leads.length} leads na sua base de prospecção`}</p></div>
        <Button asChild className="h-10"><Link to="/buscar"><Search />Buscar negócios<ArrowRight /></Link></Button>
      </div>
      {isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar os dados do painel.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi label="Taxa de conversão" valor={`${taxa}%`} sub={`${fechados} de ${contatados} contatados`} icon={TrendingUp} destaque />
        <Kpi label="Receita mensal" valor={`R$ ${(fechados * PRECO_MENSAL).toLocaleString("pt-BR")}`} sub={`${fechados} anunciantes ativos`} icon={CircleDollarSign} />
        <Kpi label="Follow-ups hoje" valor={String(followups.length)} sub="Incluindo contatos atrasados" icon={CalendarClock} />
        <Kpi label="Em negociação" valor={String((cont["respondeu"] ?? 0) + (cont["reuniao"] ?? 0))} sub="Respostas e reuniões" icon={Target} />
      </div>
      <section className="border-y py-6">
        <div className="mb-6 flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Seu funil, em números</h2><p className="mt-1 text-xs text-muted-foreground">Da primeira descoberta ao anúncio fechado</p></div><Button variant="ghost" size="sm" asChild><Link to="/funil">Ver funil<ArrowRight /></Link></Button></div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
          {STATUS.map((s, index) => <Link key={s} to="/leads" search={{ status: s }} className="group min-w-0"><div className="flex items-center justify-between text-xs text-muted-foreground"><span className="font-medium">{STATUS_LABEL[s]}</span><span className="text-[10px]">0{index + 1}</span></div><div className="mt-2 flex items-center gap-2"><span className="text-3xl font-semibold tabular-nums">{isLoading ? "—" : cont[s]}</span><ArrowDownRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-1" /></div><progress value={cont[s] ?? 0} max={max} className={`crm-progress mt-4 h-1.5 w-full ${s === "fechado" ? "crm-progress-success" : s === "perdido" ? "crm-progress-muted" : ""}`} aria-label={STATUS_LABEL[s]} /></Link>)}
        </div>
      </section>
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-md bg-accent"><CalendarClock className="size-5" /></div><div><h2 className="text-lg font-semibold">Próximos contatos</h2><p className="text-xs text-muted-foreground">Follow-ups de hoje e atrasados</p></div></div><span className="rounded-md border bg-card px-2.5 py-1 text-xs font-medium">{followups.length} pendentes</span></div>
        {isLoading ? <div className="py-12 text-center text-sm text-muted-foreground">Carregando contatos…</div> : followups.length === 0 ? <div className="flex flex-col items-center border-y border-dashed py-10 text-center"><div className="mb-3 flex size-11 items-center justify-center rounded-full bg-success/10 text-success"><Check className="size-5" /></div><h3 className="text-sm font-semibold">Tudo em dia por aqui</h3><p className="mt-1 text-sm text-muted-foreground">Nenhum follow-up pendente para hoje.</p><Button variant="ghost" size="sm" asChild className="mt-4"><Link to="/leads"><Users />Ver meus leads<ArrowRight /></Link></Button></div> : <ul className="divide-y border-y">{followups.map((l) => <li key={l.id}><Link to="/leads/$id" params={{ id: l.id }} className="flex items-center gap-3 py-4 transition-colors hover:bg-muted/50"><div className="hidden size-9 shrink-0 items-center justify-center rounded-md border bg-card text-sm font-semibold sm:flex">{l.nome.charAt(0)}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{l.nome}</div><div className="mt-1 truncate text-xs text-muted-foreground">{l.categoria || "Negócio local"}</div></div><span className={l.proximo_followup && l.proximo_followup < hoje ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{l.proximo_followup && l.proximo_followup < hoje ? `Atrasado · ${l.proximo_followup.split("-").reverse().join("/")}` : "Hoje"}</span><div className="hidden sm:block"><StatusBadge status={l.status} /></div><ScoreBadge score={l.score} /><ArrowRight className="size-4 shrink-0 text-muted-foreground" /></Link></li>)}</ul>}
      </section>
    </div>
  );
}

function Kpi({ label, valor, sub, icon: Icon, destaque }: { label: string; valor: string; sub: string; icon: LucideIcon; destaque?: boolean }) {
  return <div className={destaque ? "rounded-lg bg-primary p-4 text-primary-foreground lg:p-5" : "rounded-lg border bg-card p-4 lg:p-5"}><div className="flex items-start justify-between gap-2"><span className="text-xs font-medium">{label}</span><Icon className="size-[18px] shrink-0 opacity-60" /></div><div className="mt-5 text-3xl font-bold tabular-nums">{valor}</div><div className={destaque ? "mt-2 text-[11px] opacity-70" : "mt-2 text-[11px] text-muted-foreground"}>{sub}</div></div>;
}
