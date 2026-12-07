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
    <header className="sticky top-0 z-30 flex h-[var(--header-h)] items-center justify-between bg-brand px-2.5 text-white md:px-8 lg:px-10">
      <div className="relative h-8 w-[6rem] shrink-0 overflow-hidden sm:w-[7rem] md:h-10 md:w-[11rem] lg:h-11 lg:w-[12rem]">
        <img
          src="/logo2.png"
          alt="Refê. Recarregou, validou, comeu."
          className="pointer-events-none absolute left-0 top-[-60%] h-auto w-full max-w-none brightness-0 invert md:top-[-75%]"
        />
        <span
          aria-hidden="true"
          className="absolute rounded-[2px] bg-sun-deep"
          style={{ left: "49.7%", top: "58%", width: "4.5%", height: "13%" }}
        />
      </div>
      <div className="text-right leading-none">
        <p className="text-xs font-bold text-white/90 md:text-sm">
          {agora ? formatarData(agora) : "\u00A0"}
        </p>
        <p className="mt-0.5 text-xl font-extrabold tracking-tight md:text-2xl lg:text-3xl">
          {agora ? formatarHora(agora) : "\u00A0"}
        </p>
      </div>
    </header>
  );
}
