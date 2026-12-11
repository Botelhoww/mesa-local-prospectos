import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Search, Loader2, MapPin, History } from "lucide-react";
import { buscarLeads } from "@/lib/crm.functions";
import { CATEGORIAS_SUGERIDAS, formatDist, RESTAURANTE } from "@/lib/crm";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/buscar")({
  head: () => ({ meta: [{ title: "Buscar leads — MidiaSB Prospecção" }, { name: "description", content: "Encontre negócios locais próximos ao Encontro Paulistano para anunciar com a MidiaSB." }, { property: "og:title", content: "Buscar leads — MidiaSB Prospecção" }, { property: "og:description", content: "Encontre negócios locais próximos ao Encontro Paulistano para anunciar com a MidiaSB." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold ">Buscar negócios</h1>
        <p className="mt-2 text-sm text-muted-foreground">Novas oportunidades perto do seu ponto de mídia.</p>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div>
      <form
        className="space-y-6 border-y py-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (termo.trim().length < 2) { toast.error("Digite o que procurar"); return; }
          m.mutate({ termo: termo.trim(), raio });
        }}
      >
        <div className="text-sm font-semibold">Que tipo de negócio você procura?</div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-11 pl-9 text-base" placeholder="Ex.: salão de beleza" value={termo} onChange={(e) => setTermo(e.target.value)} aria-label="Termo de busca" />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS_SUGERIDAS.map((c) => (
            <Button
              variant="outline"
              size="sm"
              type="button"
              aria-pressed={termo === c}
              key={c}
              onClick={() => setTermo(c)}
              className={cn(
                "h-auto whitespace-normal rounded-md px-3 py-2 text-xs capitalize",
                termo === c ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
              )}
            >
              {c}
            </Button>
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
        <div className="rounded-lg border border-primary bg-accent p-4">
          <div className="font-bold">{m.data.total} negócios encontrados</div>
          <div className="mt-1 text-sm text-muted-foreground">
            <span className="rounded bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">{m.data.novos} novos</span> · {m.data.existentes} já estavam no CRM
          </div>
          <Link to="/leads" className="mt-3 inline-block text-sm font-semibold underline decoration-primary decoration-2 underline-offset-4">
            Ver leads →
          </Link>
        </div>
      )}

      </div>
      <aside className="space-y-8">
        <div className="border-l-2 border-primary pl-5 py-2">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground"><MapPin className="size-4" />PONTO DE MÍDIA</div>
          <h2 className="font-semibold">{RESTAURANTE.nome}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{RESTAURANTE.endereco}</p>
          <div className="mt-4 inline-flex items-center gap-2 bg-accent px-3 py-1.5 text-xs font-medium">Raio selecionado · {formatDist(raio)}</div>
        </div>
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><History className="size-4 text-muted-foreground" />Buscas recentes</h2>
        <ul className="divide-y border-y">
          {(historico.data ?? []).map((b) => (
            <li key={b.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <Button variant="ghost" className="h-auto min-w-0 justify-start whitespace-normal px-0 py-1 text-left capitalize" onClick={() => { setTermo(b.termo); setRaio(b.raio_m); }}>{b.termo}</Button>
              <span className="text-muted-foreground">{formatDist(b.raio_m)} · {b.total_encontrado}</span>
            </li>
          ))}
          {historico.data?.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Nenhuma busca ainda.</li>}
        </ul>
      </section>
      </aside>
      </div>
    </div>
  );
}
