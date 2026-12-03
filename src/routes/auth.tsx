import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/brand/logo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — MidiaSB Prospecção" },
      { name: "description", content: "Acesso da equipe à prospecção da midiaSB." },
      { property: "og:title", content: "Entrar — MidiaSB Prospecção" },
      { property: "og:description", content: "Acesso da equipe à prospecção da midiaSB." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setLoading(false);
    if (error) { toast.error("E-mail ou senha inválidos."); return; }
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-brand-ink px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))] sm:items-center sm:justify-center sm:py-12">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-10 text-center">
          <h1 className="text-[2.75rem]">
            <Logo />
          </h1>
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.25em] text-neutral-400">Prospecção</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl bg-card p-5 shadow-xl sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight">Entrar</h2>
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="senha">Senha</Label>
            <Input id="senha" type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <Button type="submit" size="lg" className="w-full font-semibold" disabled={loading}>
            Entrar
          </Button>
        </form>
      </div>
    </div>
  );
}
