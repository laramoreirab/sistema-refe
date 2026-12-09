"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowRight, IconList, IconLogout } from "@/components/icons";
import { Screen } from "@/components/screen";
import { SuccessMark } from "@/components/success-mark";
import { CHAVE_ULTIMA_LEITURA, formatarReais, lerAluno } from "@/lib/sessao";

// Valor médio de uma refeição usado apenas para exibir a estimativa de refeições.
const VALOR_REFEICAO_CENTAVOS = 710;

export default function CreditosPage() {
  const router = useRouter();
  const [aluno, setAluno] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const dados = lerAluno();
    if (!dados) {
      router.replace("/");
      return;
    }
    // Só marca a leitura como vista quando esta tela realmente abriu.
    if (dados.recebidoEm) sessionStorage.setItem(CHAVE_ULTIMA_LEITURA, dados.recebidoEm);
    setAluno(dados);
    setCarregando(false);
  }, [router]);

  if (carregando || !aluno) {
    return (
      <Screen variant="creditos">
        <div className="relative z-10 grid min-h-[calc(100dvh-var(--header-h))] place-items-center">
          <p className="text-lg font-extrabold text-muted">Carregando...</p>
        </div>
      </Screen>
    );
  }

  const saldo = aluno.saldoCentavos ?? 0;
  const refeicoes = Math.floor(saldo / VALOR_REFEICAO_CENTAVOS);

  return (
    <Screen variant="creditos">
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-var(--header-h))] w-full max-w-xl flex-col items-center justify-center gap-8 px-6 py-8 text-center md:max-w-3xl md:py-10 lg:max-w-6xl lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:px-16 lg:text-left">
        <div className="w-full lg:max-w-xl">
          <SuccessMark className="lg:mx-0" />
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink md:text-5xl lg:text-6xl">
            {aluno.resultado === "SEM_CREDITOS" ? "Carteirinha reconhecida!" : "Créditos validados!"}
          </h1>
          <p className="mt-2 text-base font-semibold text-muted md:text-lg lg:text-xl">
            {aluno.resultado === "SEM_CREDITOS"
              ? "Sua carteirinha não possui créditos no momento."
              : "Você já pode acessar o restaurante."}
          </p>
          {aluno.nome ? (
            <>
              <p className="mt-6 text-xl font-extrabold text-ink md:text-2xl">{aluno.nome}</p>
              <p className="mt-5 text-sm font-bold text-muted md:text-base">Seu saldo</p>
              <p className="text-5xl font-extrabold tracking-tight text-brand md:text-6xl lg:text-7xl">
                {formatarReais(saldo)}
              </p>
              <p className="mt-2 text-base font-semibold text-muted md:text-lg">
                Equivalente a {refeicoes} {refeicoes === 1 ? "refeição" : "refeições"}.
              </p>
            </>
          ) : null}
        </div>

        <div className="flex w-full max-w-md flex-col gap-3 lg:max-w-sm lg:shrink-0">
          <Link
            href="/extrato"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-base font-extrabold text-white shadow-[0_12px_24px_rgba(26,125,69,0.24)] transition hover:bg-brand-dark md:h-16 md:text-lg"
          >
            <IconList />
            Consultar extrato
            <IconArrowRight />
          </Link>
          <Link
            href="/"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-ink/10 bg-white px-6 text-base font-extrabold text-ink transition hover:bg-cream md:h-16 md:text-lg"
          >
            <IconLogout />
            Encerrar atendimento
          </Link>
        </div>
      </div>
    </Screen>
  );
}
