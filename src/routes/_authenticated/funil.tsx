import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DndContext, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { STATUS, STATUS_LABEL, formatDist, type Status } from "@/lib/crm";
import { ScoreBadge } from "@/components/crm/badges";

export const Route = createFileRoute("/_authenticated/funil")({
  head: () => ({ meta: [{ title: "Funil — MidiaSB Prospecção" }] }),
  component: Funil,
});

type Card = { id: string; nome: string; categoria: string | null; score: number; status: Status; distancia_m: number | null };

function Funil() {
  const qc = useQueryClient();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );
  const { data: leads = [] } = useQuery({
    queryKey: ["leads", "funil"],
    queryFn: async () => {
      const { data, error } = await supabase.from("leads").select("id,nome,categoria,score,status,distancia_m").order("score", { ascending: false }).limit(1000);
      if (error) throw error;
      return data as Card[];
    },
  });
  const mover = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("leads").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onMutate: ({ id, status }) => {
      qc.setQueryData<Card[]>(["leads", "funil"], (old) => old?.map((l) => (l.id === id ? { ...l, status } : l)));
    },
    onError: () => toast.error("Não foi possível mover o lead"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
  function onDragEnd(e: DragEndEvent) {
    const status = e.over?.id as Status | undefined;
    const id = String(e.active.id);
    const atual = leads.find((l) => l.id === id);
    if (status && atual && atual.status !== status) mover.mutate({ id, status });
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold tracking-tight">Funil</h1>
      <p className="text-sm text-muted-foreground">Arraste os cartões entre as colunas (no celular, segure e arraste).</p>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4">
          {STATUS.map((s) => (
            <Coluna key={s} status={s} leads={leads.filter((l) => l.status === s)} />
          ))}
        </div>
      </DndContext>
    </div>
  );
}

function Coluna({ status, leads }: { status: Status; leads: Card[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div ref={setNodeRef} className={`w-72 shrink-0 snap-start rounded-2xl p-2 ${isOver ? "bg-primary/10" : "bg-muted"}`}>
      <div className="flex items-center justify-between px-2 py-1.5 text-sm font-bold">
        {STATUS_LABEL[status]} <span className="text-muted-foreground">{leads.length}</span>
      </div>
      <div className="min-h-24 space-y-2">
        {leads.map((l) => <Cartao key={l.id} lead={l} />)}
      </div>
    </div>
  );
}

function Cartao({ lead }: { lead: Card }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}
      className={`touch-none rounded-xl border bg-card p-3 shadow-sm ${isDragging ? "z-50 opacity-80 shadow-lg" : ""}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Link to="/leads/$id" params={{ id: lead.id }} className="truncate font-semibold hover:underline">{lead.nome}</Link>
        <ScoreBadge score={lead.score} />
      </div>
      <div className="truncate text-xs text-muted-foreground">{lead.categoria} · {formatDist(lead.distancia_m)}</div>
    </div>
  );
}
