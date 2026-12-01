import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Totem CRM — Encontro Paulistano" },
      { name: "description", content: "Prospecção de anunciantes para o totem do Encontro Paulistano." },
      { property: "og:title", content: "Totem CRM — Encontro Paulistano" },
      { property: "og:description", content: "Prospecção de anunciantes para o totem do Encontro Paulistano." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
