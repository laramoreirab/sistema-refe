"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconArrowRight, IconCard, IconKey } from "@/components/icons";
import { Screen } from "@/components/screen";
import { ultimaLeituraRfid } from "@/lib/api";
import { CHAVE_ULTIMA_LEITURA, salvarAluno } from "@/lib/sessao";

const MENSAGENS_ERRO = {
  CARTEIRINHA_DESCONHECIDA: "Carteirinha não reconhecida. Procure um atendente.",
  CARTEIRINHA_BLOQUEADA: "Carteirinha bloqueada. Procure um atendente.",
};

export default function BoasVindasPage() {
  const router = useRouter();
  const [aviso, setAviso] = useState("");
  const [lendo, setLendo] = useState(false);
  const processada = useRef(null);

  useEffect(() => {
    let ativo = true;
    let espera;
    processada.current = sessionStorage.getItem(CHAVE_ULTIMA_LEITURA);
    router.prefetch("/creditos"); // baixa a próxima tela com antecedência

    async function consultar() {
      try {
        const { dados } = await ultimaLeituraRfid();
        if (!ativo) return;
        const leitura = dados?.leitura;
        setLendo(leitura?.resultado === "PROCESSANDO");
        if (!leitura || leitura.resultado === "PROCESSANDO") return;
        if (leitura.recebidoEm === processada.current) return;
        processada.current = leitura.recebidoEm;

        if (leitura.resultado === "CREDITOS_CONFIRMADOS" || leitura.resultado === "SEM_CREDITOS") {
          ativo = false; // para de consultar e mantém o carregamento até a troca
          setLendo(true);
          salvarAluno({ ...(leitura.aluno ?? {}), resultado: leitura.resultado, recebidoEm: leitura.recebidoEm });
          router.push("/creditos");
          return;
        }
        sessionStorage.setItem(CHAVE_ULTIMA_LEITURA, leitura.recebidoEm);
        setAviso(MENSAGENS_ERRO[leitura.resultado] ?? "Não foi possível validar a carteirinha.");
      } catch {
        // Backend indisponível: tenta novamente no próximo ciclo.
        if (ativo) setLendo(false);
      }
    }

    // A próxima consulta só começa depois que a anterior termina.
    async function ciclo() {
      await consultar();
      if (ativo) espera = setTimeout(ciclo, 800);
    }

    ciclo();
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [router]);

  return (
    <Screen variant="boasVindas">
      {lendo ? (
        <div role="status" className="fixed inset-0 z-40 grid place-items-center bg-cream">
          <div className="text-center">
            <p className="text-2xl font-extrabold text-ink md:text-4xl">Lendo sua carteirinha...</p>
            <div className="mx-auto mt-4 h-1.5 w-40 overflow-hidden rounded-full bg-ink/10">
              <div className="animate-waitbar h-full w-10 rounded-full bg-brand" />
            </div>
          </div>
        </div>
      ) : null}
      <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-var(--header-h))] w-full max-w-6xl content-center gap-8 px-6 py-8 md:px-10 md:py-10 lg:grid-cols-2 lg:items-center lg:gap-x-16 lg:px-14">
        <div className="contents lg:flex lg:min-h-[26rem] lg:flex-col lg:justify-center">
          <h1 className="max-w-xl text-[2.6rem] font-extrabold leading-[1.02] tracking-tight text-ink md:text-6xl lg:text-7xl">
            Bem-vindo
            <br />
            ao Refê
          </h1>
          <p className="mt-3 max-w-md text-base font-semibold text-muted md:text-lg">
            Escolha uma opção para continuar.
          </p>
          <div className="relative order-4 mt-2 w-fit max-w-[220px] lg:order-none lg:mt-16">
            <p className="rotate-[-4deg] font-hand text-[1.7rem] font-semibold leading-tight text-ink md:text-3xl">
              Seu intervalo é curto demais pra ficar em fila.
            </p>
            <svg aria-hidden="true" viewBox="0 0 42 44" className="pointer-events-none absolute -right-3 -top-5 h-10 w-10 text-brand md:-right-5 md:-top-6 md:h-12 md:w-12">
              <path d="M8 20 19 3M18 25 35 12M20 32 38 29" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.5" />
            </svg>
          </div>
        </div>

        <div className="flex flex-col gap-4 md:gap-5">
          <Link
            href="/senha"
            className="flex items-center gap-4 rounded-[28px] bg-white px-4 py-4 shadow-[0_10px_28px_rgba(20,48,40,0.08)] transition hover:-translate-y-0.5 md:gap-5 md:px-6 md:py-5"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sun text-ink md:h-16 md:w-16">
              <IconKey className="h-7 w-7 md:h-8 md:w-8" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-lg font-extrabold leading-tight text-ink md:text-xl">
                Possui uma senha temporária?
              </span>
              <span className="mt-1 block text-sm font-semibold text-ink/70 md:text-base">
                Retire sua tag de acesso.
              </span>
            </span>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white md:h-14 md:w-14">
              <IconArrowRight className="h-5 w-5 md:h-6 md:w-6" />
            </span>
          </Link>

          <div className="flex items-center gap-4 rounded-[28px] bg-mint px-4 py-4 opacity-90 md:gap-5 md:px-6 md:py-5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand text-white md:h-16 md:w-16">
              <IconCard className="h-7 w-7 md:h-8 md:w-8" />
            </span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-lg font-extrabold leading-tight text-ink md:text-xl">
                Validar créditos
              </span>
              <span className="mt-1 block text-sm font-semibold text-ink/70 md:text-base">
                Encoste sua carteirinha no leitor RFID.
              </span>
            </span>
          </div>
        </div>

        {aviso ? (
          <p className="relative z-10 rounded-2xl bg-peach px-5 py-4 text-center text-base font-extrabold text-warn md:text-lg lg:col-span-2">
            {aviso}
          </p>
        ) : null}
      </div>
    </Screen>
  );
}
