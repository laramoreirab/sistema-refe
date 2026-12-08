"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowLeft, IconList, IconLogout, IconSpark, IconTrend, IconWallet } from "@/components/icons";
import { Screen } from "@/components/screen";
import { formatarData, formatarReais, lerAluno } from "@/lib/sessao";

const VALOR_REFEICAO_CENTAVOS = 710;

function formatarHora(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function ExtratoPage() {
  const router = useRouter();
  const [aluno, setAluno] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const dados = lerAluno();
    if (!dados) {
      router.replace("/");
      return;
    }
    setAluno(dados);
    setCarregando(false);
  }, [router]);

  if (carregando || !aluno) {
    return (
      <Screen variant="extrato">
        <div className="relative z-10 grid min-h-[calc(100dvh-var(--header-h))] place-items-center">
          <p className="text-lg font-extrabold text-muted">Carregando...</p>
        </div>
      </Screen>
    );
  }

  const saldo = aluno.saldoCentavos ?? 0;
  const refeicoes = Math.max(0, Math.floor(saldo / VALOR_REFEICAO_CENTAVOS));
  const movimentacoes = aluno.movimentacoes ?? [];
  const primeiraRecarga = movimentacoes.find((item) => item.valorCentavos > 0) ?? null;

  return (
    <Screen variant="extrato">
      <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-var(--header-h))] w-full max-w-6xl gap-6 px-5 py-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-8 md:px-8 md:py-8 lg:px-12">
        <section className="flex flex-col">
          <h1 className="text-4xl font-extrabold tracking-tight text-ink md:text-5xl">
            Olá, {aluno.primeiroNome ?? "aluno"}!
          </h1>
          <p className="mt-2 max-w-sm text-base font-semibold text-muted md:text-lg">
            Aqui está seu saldo e suas movimentações.
          </p>

          <div className="relative mt-6 overflow-hidden rounded-[28px] bg-brand p-6 text-white shadow-[0_14px_32px_rgba(26,125,69,0.24)] md:p-7">
            <img
              src="/mancha1.png"
              alt=""
              className="pointer-events-none absolute -right-16 -top-12 w-56 opacity-50"
            />
            <div className="relative flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15">
                <IconWallet />
              </span>
              <p className="text-sm font-bold text-white/90">Seu saldo</p>
            </div>
            <p className="relative mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
              {formatarReais(saldo)}
            </p>
            <span className="relative mt-4 inline-flex rounded-full bg-sun px-3 py-1 text-sm font-extrabold text-ink">
              {refeicoes} {refeicoes === 1 ? "refeição disponível" : "refeições disponíveis"}
            </span>
          </div>

          {primeiraRecarga ? (
            <div className="mt-4 flex items-center gap-4 rounded-[28px] bg-white p-5 shadow-[0_8px_24px_rgba(22,48,40,0.06)]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-mint text-brand">
                <IconTrend />
              </span>
              <div>
                <p className="text-sm font-bold text-muted">Última recarga</p>
                <p className="text-2xl font-extrabold text-ink">
                  {formatarReais(primeiraRecarga.valorCentavos)}
                </p>
                <p className="text-sm font-semibold text-muted">
                  Realizada via PIX em {formatarData(primeiraRecarga.data)} às {formatarHora(primeiraRecarga.data)}
                </p>
              </div>
            </div>
          ) : null}

          <p className="relative mt-auto hidden max-w-[250px] pt-8 font-hand text-[1.75rem] font-semibold leading-tight text-ink md:block">
            <IconSpark className="absolute -left-2 -top-4 h-7 w-7" />
            Mais autonomia para você e mais organização para o RU.
          </p>
        </section>

        <section className="flex flex-col pb-12">
          <div id="movimentacoes" className="overflow-hidden rounded-[28px] bg-white shadow-[0_10px_30px_rgba(22,48,40,0.06)]">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-cream text-brand">
                  <IconList className="h-4 w-4" />
                </span>
                Movimentações
              </h2>
              <a href="#movimentacoes" className="text-sm font-extrabold text-brand">
                Ver todas
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-cream text-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Data</th>
                    <th className="px-5 py-3 font-bold">Descrição</th>
                    <th className="px-5 py-3 text-right font-bold">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {movimentacoes.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-5 py-6 text-center font-semibold text-muted">
                        Nenhuma movimentação encontrada.
                      </td>
                    </tr>
                  ) : (
                    movimentacoes.map((item) => {
                      const positivo = item.valorCentavos > 0;
                      return (
                        <tr key={item.id} className="border-t border-ink/5">
                          <td className="px-5 py-3.5 font-semibold text-ink/80">
                            {formatarData(item.data)}
                          </td>
                          <td className="px-5 py-3.5 font-bold text-ink">
                            {item.descricao}
                          </td>
                          <td
                            className={`px-5 py-3.5 text-right font-extrabold ${
                              positivo ? "text-brand" : "text-danger"
                            }`}
                          >
                            {positivo ? "+ " : "− "}
                            {formatarReais(item.valorCentavos)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link
              href="/creditos"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-ink/10 bg-white px-4 text-sm font-extrabold text-ink transition hover:bg-cream md:text-base"
            >
              <IconArrowLeft />
              Voltar
            </Link>
            <Link
              href="/"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-sm font-extrabold text-white transition hover:bg-brand-dark md:text-base"
            >
              <IconLogout />
              Encerrar atendimento
            </Link>
          </div>

          <p className="relative mt-6 max-w-[240px] font-hand text-2xl font-semibold leading-tight text-ink md:hidden">
            Mais autonomia para você e mais organização para o RU.
          </p>
        </section>
      </div>
    </Screen>
  );
}
