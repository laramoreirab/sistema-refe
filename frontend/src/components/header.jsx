"use client";

import { useEffect, useState } from "react";

const dias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function formatarData(data) {
  return `${dias[data.getDay()]}, ${data.getDate()} de ${meses[data.getMonth()]}`;
}

function formatarHora(data) {
  return data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function Header() {
  const [agora, setAgora] = useState(null);

  useEffect(() => {
    const atualizar = () => setAgora(new Date());
    atualizar();
    const id = setInterval(atualizar, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-[var(--header-h)] items-center justify-between bg-brand px-5 text-white md:px-8 lg:px-10">
      <div className="relative h-8 w-[10rem] overflow-hidden md:h-[2.1rem] md:w-[14rem] lg:h-[2.4rem] lg:w-[16rem]">
        <img
          src="/logo2.png"
          alt="Refê. Recarregou, validou, comeu."
          className="pointer-events-none absolute left-0 w-full max-w-none brightness-0 invert"
          style={{ height: "275.5%", top: "-90.8%" }}
        />
        <span
          aria-hidden="true"
          className="absolute rounded-[2px] bg-sun-deep"
          style={{ left: "45.2%", top: "74%", width: "4.5%", height: "20%" }}
        />
      </div>
      <div className="text-right leading-none">
        <p className="text-[13px] font-bold text-white/90 md:text-sm lg:text-base">
          {agora ? formatarData(agora) : "\u00A0"}
        </p>
        <p className="mt-1 text-[1.65rem] font-extrabold tracking-tight md:text-3xl lg:text-4xl">
          {agora ? formatarHora(agora) : "\u00A0"}
        </p>
      </div>
    </header>
  );
}
