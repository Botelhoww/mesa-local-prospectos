import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Search, Loader2 } from "lucide-react";
import { buscarLeads } from "@/lib/crm.functions";
import { CATEGORIAS_SUGERIDAS, formatDist, RESTAURANTE } from "@/lib/crm";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/buscar")({
  head: () => ({ meta: [{ title: "Buscar leads — MidiaSB Prospecção" }] }),
  component: Buscar,
});

function Buscar() {
  const [termo, setTermo] = useState("");
  const [raio, setRaio] = useState(1000);
  const qc = useQueryClient();
  const buscar = useServerFn(buscarLeads);
  const historico = useQuery({
    queryKey: ["buscas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("buscas").select("*").order("created_at", { ascending: false }).limit(8);
      if (error) throw error;
      return data;
    },
  });
  const m = useMutation({
    mutationFn: (v: { termo: string; raio: number }) => buscar({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["buscas"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Falha na busca"),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Buscar negócios</h1>
        <p className="text-sm text-muted-foreground">Ao redor de {RESTAURANTE.endereco}</p>
      </div>
      <form
        className="space-y-5 rounded-2xl border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (termo.trim().length < 2) { toast.error("Digite o que procurar"); return; }
          m.mutate({ termo: termo.trim(), raio });
        }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-11 pl-9 text-base" placeholder="Ex.: salão de beleza" value={termo} onChange={(e) => setTermo(e.target.value)} aria-label="Termo de busca" />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS_SUGERIDAS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setTermo(c)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                termo === c ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Raio</span>
            <span className="tabular-nums text-muted-foreground">{formatDist(raio)}</span>
          </div>
          <Slider min={200} max={2000} step={100} value={[raio]} onValueChange={(v) => setRaio(v[0] ?? 1000)} aria-label="Raio" />
        </div>
        <Button type="submit" className="h-11 w-full text-base" disabled={m.isPending}>
          {m.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Buscando…</> : "Buscar"}
        </Button>
      </form>

      {m.data && (
        <div className="rounded-2xl border border-primary bg-accent p-4">
          <div className="font-bold">{m.data.total} negócios encontrados</div>
          <div className="mt-1 text-sm text-muted-foreground">
            <span className="rounded bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">{m.data.novos} novos</span> · {m.data.existentes} já estavam no CRM
          </div>
          <Link to="/leads" className="mt-3 inline-block text-sm font-semibold underline decoration-primary decoration-2 underline-offset-4">
            Ver leads →
          </Link>
        </div>
      )}

      <section>
        <h2 className="mb-2 text-sm font-bold text-muted-foreground">Buscas recentes</h2>
        <ul className="divide-y rounded-2xl border bg-card">
          {(historico.data ?? []).map((b) => (
            <li key={b.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <button className="font-medium hover:underline" onClick={() => { setTermo(b.termo); setRaio(b.raio_m); }}>{b.termo}</button>
              <span className="text-muted-foreground">{formatDist(b.raio_m)} · {b.total_encontrado}</span>
            </li>
          ))}
          {historico.data?.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Nenhuma busca ainda.</li>}
        </ul>
      </section>
    </div>
  );
}
