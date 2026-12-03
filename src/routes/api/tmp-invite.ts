import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/tmp-invite")({
  server: { handlers: { POST: async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail("prospecao@midiasb.com.br");
    return Response.json({ ok: !error, msg: error?.message ?? null });
  } } },
});
