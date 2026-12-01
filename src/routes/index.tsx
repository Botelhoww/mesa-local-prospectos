import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "MidiaSB Prospecção" },
      { name: "description", content: "Prospecção de anunciantes locais para a midiaSB." },
      { property: "og:title", content: "MidiaSB Prospecção" },
      { property: "og:description", content: "Prospecção de anunciantes locais para a midiaSB." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
