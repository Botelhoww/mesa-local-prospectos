import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PRIORIDADES, PRIORIDADE_LABEL, STATUS, STATUS_LABEL, formatDist, isPrioridade, type Status } from "@/lib/crm";
import { PrioridadeBadge, StatusBadge, ScoreBadge } from "@/components/crm/badges";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SEM_PRIORIDADE = "sem";

type Search = { status?: string | undefined; prioridade?: string | undefined; categoria?: string | undefined; scoreMin?: number | undefined; distMax?: number | undefined; ordem?: string | undefined };

export const Route = createFileRoute("/_authenticated/leads/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof s["status"] === "string") out.status = s["status"];
    if (typeof s["prioridade"] === "string") out.prioridade = s["prioridade"];
    if (typeof s["categoria"] === "string") out.categoria = s["categoria"];
    if (s["scoreMin"] != null && !isNaN(Number(s["scoreMin"]))) out.scoreMin = Number(s["scoreMin"]);
    if (s["distMax"] != null && !isNaN(Number(s["distMax"]))) out.distMax = Number(s["distMax"]);
    if (typeof s["ordem"] === "string") out.ordem = s["ordem"];
    return out;
  },
  head: () => ({ meta: [{ title: "Leads — MidiaSB Prospecção" }, { name: "description", content: "Organize e filtre os potenciais anunciantes da MidiaSB por score, distância e prioridade." }, { property: "og:title", content: "Leads — MidiaSB Prospecção" }, { property: "og:description", content: "Organize e filtre os potenciais anunciantes da MidiaSB por score, distância e prioridade." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Leads,
});

function Leads() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Partial<Search>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["leads", "lista"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("id,nome,categoria,bairro,distancia_m,nota,total_avaliacoes,score,status,telefone,prioridade_ia")
        .order("score", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const categorias = useMemo(() => [...new Set(leads.map((l) => l.categoria).filter(Boolean))].sort() as string[], [leads]);
  const filtrados = leads
    .filter((l) => !search.status || l.status === search.status)
    .filter((l) =>
      !search.prioridade ||
      (search.prioridade === SEM_PRIORIDADE ? !isPrioridade(l.prioridade_ia) : l.prioridade_ia === search.prioridade),
    )
    .filter((l) => !search.categoria || l.categoria === search.categoria)
    .filter((l) => !search.scoreMin || l.score >= search.scoreMin)
    .filter((l) => !search.distMax || (l.distancia_m ?? 99999) <= search.distMax)
    .sort((a, b) =>
      search.ordem === "distancia" ? (a.distancia_m ?? 0) - (b.distancia_m ?? 0) : b.score - a.score,
    );

  const ALL = "__todos";
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold ">Leads</h1>
          <p className="mt-2 text-sm text-muted-foreground">{isLoading ? "Carregando…" : `${filtrados.length} de ${leads.length} negócios na sua base`}</p>
        </div>
        <Button asChild><Link to="/buscar"><Search />Buscar negócios<ArrowRight /></Link></Button>
      </div>
      <div className="border-y py-5">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><SlidersHorizontal className="size-3.5" />Filtros e ordenação</div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-6 [&_button]:w-full [&_button]:min-w-0 [&_button]:bg-card [&_button_span]:truncate">
        <Select value={search.status ?? ALL} onValueChange={(v) => set({ status: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="Status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os status</SelectItem>
            {STATUS.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={search.prioridade ?? ALL} onValueChange={(v) => set({ prioridade: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="Prioridade"><SelectValue placeholder="Prioridade" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as prioridades</SelectItem>
            {PRIORIDADES.map((p) => <SelectItem key={p} value={p}>Prioridade {PRIORIDADE_LABEL[p].toLowerCase()}</SelectItem>)}
            <SelectItem value={SEM_PRIORIDADE}>Sem prioridade</SelectItem>
          </SelectContent>
        </Select>
        <Select value={search.categoria ?? ALL} onValueChange={(v) => set({ categoria: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="Categoria"><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas as categorias</SelectItem>
            {categorias.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={String(search.scoreMin ?? 0)} onValueChange={(v) => set({ scoreMin: v === "0" ? undefined : Number(v) })}>
          <SelectTrigger aria-label="Score mínimo"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Qualquer score</SelectItem>
            {[40, 50, 60, 70, 80].map((n) => <SelectItem key={n} value={String(n)}>Score ≥ {n}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={String(search.distMax ?? 0)} onValueChange={(v) => set({ distMax: v === "0" ? undefined : Number(v) })}>
          <SelectTrigger aria-label="Distância máxima"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Qualquer distância</SelectItem>
            {[300, 500, 1000, 1500].map((n) => <SelectItem key={n} value={String(n)}>Até {formatDist(n)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={search.ordem ?? "score"} onValueChange={(v) => set({ ordem: v === "score" ? undefined : v })}>
          <SelectTrigger aria-label="Ordenar"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Maior score</SelectItem>
            <SelectItem value="distancia">Mais perto</SelectItem>
          </SelectContent>
        </Select>
      </div>

      </div>
      {/* Celular: cartões */}
      <ul className="space-y-2 md:hidden">
        {filtrados.map((l) => (
          <li key={l.id}>
            <Link to="/leads/$id" params={{ id: l.id }} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-lg border bg-card p-4">
              <div className="min-w-0">
                <div className="truncate font-semibold">{l.nome}</div>
                <div className="truncate text-xs text-muted-foreground">{l.categoria} · {formatDist(l.distancia_m)}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <StatusBadge status={l.status as Status} />
                  {isPrioridade(l.prioridade_ia) && <PrioridadeBadge prioridade={l.prioridade_ia} />}
                </div>
              </div>
              <ScoreBadge score={l.score} />
            </Link>
          </li>
        ))}
      </ul>

      {/* Desktop: tabela */}
      <div className="hidden overflow-x-auto border-y bg-card md:block">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Negócio</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3">Distância</th>
              <th className="px-4 py-3">Avaliações</th>
              <th className="px-4 py-3">Prioridade</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtrados.map((l) => (
              <tr key={l.id} className="hover:bg-muted/50">
                <td className="px-4 py-3"><ScoreBadge score={l.score} /></td>
                <td className="px-4 py-3">
                  <Link to="/leads/$id" params={{ id: l.id }} className="font-semibold hover:underline">{l.nome}</Link>
                  {l.bairro && <div className="text-xs text-muted-foreground">{l.bairro}</div>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{l.categoria}</td>
                <td className="px-4 py-3 tabular-nums">{formatDist(l.distancia_m)}</td>
                <td className="px-4 py-3 tabular-nums">{l.nota ?? "—"} ★ ({l.total_avaliacoes ?? 0})</td>
                <td className="px-4 py-3"><PrioridadeBadge prioridade={l.prioridade_ia} /></td>
                <td className="px-4 py-3"><StatusBadge status={l.status as Status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!isLoading && leads.length === 0 && (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nenhum lead ainda. <Link to="/buscar" className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4">Faça uma busca</Link>.
        </div>
      )}
    </div>
  );
}
