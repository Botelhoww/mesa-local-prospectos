import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Search, Users, Columns3, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME, Logo } from "@/components/brand/logo";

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
  { to: "/buscar", label: "Buscar", icon: Search },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/funil", label: "Funil", icon: Columns3 },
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
    <div className="min-h-dvh bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 bg-brand-ink pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
          <Link to="/dashboard" className="flex items-baseline gap-2.5" aria-label={`${APP_NAME} — Painel`}>
            <Logo className="text-[1.375rem]" />
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-400 sm:inline">Prospecção</span>
          </Link>
          <nav className="hidden gap-1 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                activeProps={{ className: "bg-white/10 !text-white shadow-[inset_0_-2px_0_var(--brand)]" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <button onClick={sair} className="ml-auto flex items-center gap-1.5 text-sm text-neutral-400 transition-colors hover:text-white">
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            className="flex flex-col items-center gap-0.5 border-t-2 border-transparent py-2.5 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "!border-brand font-semibold !text-foreground" }}
          >
            <n.icon className="h-5 w-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
