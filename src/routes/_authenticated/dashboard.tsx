import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PRECO_MENSAL, STATUS, STATUS_LABEL } from "@/lib/crm";
import { StatusBadge, ScoreBadge } from "@/components/crm/badges";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Painel — MidiaSB Prospecção" }] }),
  component: Dashboard,
});

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Dashboard() {
  const { data: leads = [], isLoading } = useQuery({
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
  const followups = leads
    .filter((l) => l.proximo_followup && l.proximo_followup <= hoje && l.status !== "fechado" && l.status !== "perdido")
    .sort((a, b) => (a.proximo_followup ?? "").localeCompare(b.proximo_followup ?? ""));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Painel</h1>
        <p className="text-sm text-muted-foreground">{isLoading ? "Carregando…" : `${leads.length} leads no total`}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Taxa de conversão" valor={`${taxa}%`} sub={`${fechados} de ${contatados} contatados`} destaque />
        <Kpi label="Receita mensal" valor={`R$ ${(fechados * PRECO_MENSAL).toLocaleString("pt-BR")}`} sub={`${fechados} anunciantes`} />
        <Kpi label="Follow-ups hoje" valor={String(followups.length)} sub="incluindo atrasados" />
        <Kpi label="Em negociação" valor={String((cont["respondeu"] ?? 0) + (cont["reuniao"] ?? 0))} sub="responderam ou reunião" />
      </div>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="mb-3 font-bold">Leads por status</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STATUS.map((s) => (
            <Link key={s} to="/leads" search={{ status: s }} className="rounded-xl bg-muted p-3 text-center hover:bg-secondary">
              <div className="text-2xl font-extrabold tabular-nums">{cont[s]}</div>
              <div className="text-xs text-muted-foreground">{STATUS_LABEL[s]}</div>
            </Link>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="mb-3 font-bold">Follow-ups de hoje</h2>
        {followups.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum follow-up para hoje. 🎉</p>
        ) : (
          <ul className="divide-y">
            {followups.map((l) => (
              <li key={l.id}>
                <Link to="/leads/$id" params={{ id: l.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{l.nome}</div>
                    <div className="text-xs text-muted-foreground">
                      {l.proximo_followup! < hoje ? `Atrasado (${l.proximo_followup!.split("-").reverse().join("/")})` : "Hoje"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={l.status} />
                    <ScoreBadge score={l.score} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, valor, sub, destaque }: { label: string; valor: string; sub: string; destaque?: boolean }) {
  return (
    <div className={destaque ? "rounded-2xl bg-primary p-4 text-primary-foreground" : "rounded-2xl border bg-card p-4"}>
      <div className={destaque ? "text-xs opacity-80" : "text-xs text-muted-foreground"}>{label}</div>
      <div className="mt-1 text-2xl font-extrabold tabular-nums">{valor}</div>
      <div className={destaque ? "text-xs opacity-80" : "text-xs text-muted-foreground"}>{sub}</div>
    </div>
  );
}
