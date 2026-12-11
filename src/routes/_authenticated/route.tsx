import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Search, Users, Columns3, LogOut, MapPin, Monitor } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME, Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { RESTAURANTE } from "@/lib/crm";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV = [
  { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { to: "/buscar", label: "Buscar negócios", mobile: "Buscar", icon: Search },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/funil", label: "Funil de vendas", mobile: "Funil", icon: Columns3 },
] as const;

function Layout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function sair() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-dvh bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-56 xl:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 flex-col bg-sidebar text-sidebar-foreground md:flex xl:w-60">
        <Link to="/dashboard" className="flex h-24 items-center px-7" aria-label={`${APP_NAME} — Painel`}><Logo className="text-3xl" /></Link>
        <div className="px-7 pb-4 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">Área comercial</div>
        <nav className="space-y-1.5 px-3">
          {NAV.map((n) => <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-md px-4 py-3 text-sm font-medium text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground" }}><n.icon className="size-[18px]" />{n.label}</Link>)}
        </nav>
        <div className="mt-auto border-t border-sidebar-border px-6 py-6">
          <div className="mb-3 flex items-center gap-2 text-xs text-sidebar-foreground/50"><Monitor className="size-4" /> Ponto de mídia</div>
          <p className="text-sm font-semibold">{RESTAURANTE.nome}</p>
          <p className="mt-1 text-xs text-sidebar-foreground/50">Itaim Bibi · São Paulo</p>
          <Button variant="ghost" onClick={sair} className="mt-5 h-8 justify-start px-0 text-xs text-sidebar-foreground/60 hover:bg-transparent hover:text-sidebar-foreground"><LogOut /> Sair da conta</Button>
        </div>
      </aside>
      <header className="sticky top-0 z-30 border-b bg-card pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center justify-between gap-3 px-5 md:px-8 xl:px-10">
          <Link to="/dashboard" className="rounded bg-sidebar px-2 py-1.5 md:hidden" aria-label={`${APP_NAME} — Painel`}><Logo className="text-xl" /></Link>
          <span className="hidden text-sm font-semibold md:inline">Prospecção de anunciantes</span>
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="size-3.5" /><span>Itaim Bibi, São Paulo</span></div>
          <Button variant="ghost" size="icon" onClick={sair} className="md:hidden" aria-label="Sair da conta" title="Sair da conta"><LogOut /></Button>
          <span className="hidden items-center gap-2 text-xs text-muted-foreground md:flex"><span className="size-1.5 rounded-full bg-success" />Equipe comercial</span>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-6 md:px-8 md:py-8 xl:px-10"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Navegação principal">
        {NAV.map((n) => <Link key={n.to} to={n.to} className="flex flex-col items-center gap-1 border-t-2 border-transparent py-3 text-[11px] font-medium text-muted-foreground" activeProps={{ className: "border-primary bg-accent text-foreground" }}><n.icon className="size-5" />{"mobile" in n ? n.mobile : n.label}</Link>)}
      </nav>
    </div>
  );
}
