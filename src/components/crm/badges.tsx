import { PRIORIDADE_LABEL, STATUS_LABEL, isPrioridade, type Prioridade, type Status } from "@/lib/crm";
import { cn } from "@/lib/utils";

const STATUS_CLS: Record<Status, string> = {
  novo: "bg-secondary text-secondary-foreground",
  contatado: "bg-accent text-accent-foreground",
  respondeu: "bg-warning/20 text-foreground",
  reuniao: "bg-primary text-primary-foreground",
  fechado: "bg-success/20 text-success",
  perdido: "bg-muted text-muted-foreground line-through",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_CLS[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const PRIORIDADE_CLS: Record<Prioridade, string> = {
  alta: "bg-success/20 text-success",
  media: "bg-warning/25 text-foreground",
  baixa: "bg-muted text-muted-foreground",
};

export function PrioridadeBadge({ prioridade }: { prioridade: string | null | undefined }) {
  if (!isPrioridade(prioridade)) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", PRIORIDADE_CLS[prioridade])}>
      {PRIORIDADE_LABEL[prioridade]}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 70 ? "bg-primary text-primary-foreground" : score >= 45 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground";
  return <span className={cn("inline-flex min-w-9 justify-center rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums", cls)}>{score}</span>;
}
