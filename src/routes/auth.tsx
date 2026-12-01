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
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      setLoading(false);
      if (error) { toast.error("E-mail ou senha inválidos."); return; }
      navigate({ to: "/dashboard" });
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: window.location.origin },
      });
      setLoading(false);
      if (error) { toast.error(error.message); return; }
      setAviso("Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.");
      setModo("entrar");
    }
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
          <h2 className="text-lg font-semibold tracking-tight">{modo === "entrar" ? "Entrar" : "Criar conta"}</h2>
          {aviso && <p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">{aviso}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="senha">Senha</Label>
            <Input id="senha" type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <Button type="submit" size="lg" className="w-full font-semibold" disabled={loading}>
            {modo === "entrar" ? "Entrar" : "Criar conta"}
          </Button>
          <button
            type="button"
            className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => setModo(modo === "entrar" ? "criar" : "entrar")}
          >
            {modo === "entrar" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
