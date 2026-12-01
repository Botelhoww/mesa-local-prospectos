import { cn } from "@/lib/utils";

export const APP_NAME = "MidiaSB Prospecção";

/**
 * Marca MidiaSB: "midia" (sempre sem acento) em peso fino + "SB" amarelo
 * enquadrado por cantoneiras (só os 4 cantos de um retângulo).
 * Pensada para fundo escuro (#0A0A0A). O tamanho segue o font-size do pai.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="midiaSB" className={cn("inline-flex items-center gap-[0.22em] leading-none text-white", className)}>
      <span aria-hidden className="font-extralight tracking-[-0.02em]">midia</span>
      <SBMark />
    </span>
  );
}

/** Só o "SB" com cantoneiras — o mesmo símbolo do favicon. */
export function SBMark({ className }: { className?: string }) {
  const canto = "pointer-events-none absolute h-[0.34em] w-[0.34em] border-brand";
  const espessura = "0.075em";
  return (
    <span aria-hidden className={cn("relative inline-flex px-[0.26em] py-[0.16em] font-bold tracking-[-0.01em] text-brand", className)}>
      SB
      <span className={cn(canto, "left-0 top-0")} style={{ borderTopWidth: espessura, borderLeftWidth: espessura }} />
      <span className={cn(canto, "right-0 top-0")} style={{ borderTopWidth: espessura, borderRightWidth: espessura }} />
      <span className={cn(canto, "bottom-0 left-0")} style={{ borderBottomWidth: espessura, borderLeftWidth: espessura }} />
      <span className={cn(canto, "bottom-0 right-0")} style={{ borderBottomWidth: espessura, borderRightWidth: espessura }} />
    </span>
  );
}
