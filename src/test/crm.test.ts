import { describe, expect, it } from "vitest";
import { calcularScore, linkWhatsApp } from "@/lib/crm";

describe("score", () => {
  it("lead colado no restaurante, muito avaliado, nota 5 e categoria local vale 100", () => {
    expect(calcularScore({ distancia_m: 0, total_avaliacoes: 500, nota: 5, categoria: "beauty_salon" })).toBe(100);
  });
  it("proximidade pesa 40%: a 2 km perde os 40 pontos", () => {
    expect(calcularScore({ distancia_m: 2000, total_avaliacoes: 500, nota: 5, categoria: "beauty_salon" })).toBe(60);
  });
  it("sem avaliações perde os 30 pontos", () => {
    expect(calcularScore({ distancia_m: 0, total_avaliacoes: 0, nota: 5, categoria: "gym" })).toBe(70);
  });
});

describe("whatsapp", () => {
  it("adiciona o 55 e remove formatação", () => {
    expect(linkWhatsApp("(11) 99999-0000", "oi")).toBe("https://wa.me/5511999990000?text=oi");
  });
});
