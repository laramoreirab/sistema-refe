"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconAlert, IconArrowLeft, IconArrowRight, IconHelp, IconLock } from "@/components/icons";
import { Screen } from "@/components/screen";
import { validarSenha } from "@/lib/api";

const TAMANHO = 6;
export default function SenhaPage() {
  const router = useRouter();
  const campo = useRef(null);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  function aoDigitarTeclado(valor) {
    const digitos = valor.replace(/\D/g, "").slice(0, TAMANHO);
    setSenha(digitos);
    if (erro) setErro("");
  }

  async function validar(event) {
    event?.preventDefault?.();
    if (senha.length !== TAMANHO || carregando) {
      setErro("Digite os 6 dígitos da senha temporária.");
      campo.current?.focus();
      return;
    }

    setCarregando(true);
    setErro("");
    try {
      const { dados } = await validarSenha(senha);
      if (dados?.sucesso && dados.dispensacaoId) {
        router.push(`/senha/validada?id=${dados.dispensacaoId}`);
        return;
      }
      setErro(dados?.mensagem ?? "Não foi possível validar a senha. Tente novamente.");
      setSenha("");
    } catch {
      setErro("Sem conexão com o sistema. Avise um atendente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Screen variant="senha">
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-var(--header-h))] w-full max-w-xl flex-col px-5 py-3 md:max-w-2xl md:px-8 md:py-5">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 rounded-full px-1 py-1.5 text-xs font-extrabold text-ink md:text-base"
        >
          <IconArrowLeft />
          Voltar
        </Link>

        <div className="flex flex-1 flex-col items-center justify-center pb-2">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#ffebc4] text-[#ed7c20] md:h-16 md:w-16">
            <IconLock className="h-6 w-6 md:h-8 md:w-8" />
          </span>
          <h1 className="mt-3 text-center text-lg font-extrabold tracking-tight text-ink md:mt-5 md:text-4xl">
            Digite sua senha temporária
          </h1>
          <p className="mt-0.5 max-w-md text-center text-[11px] font-semibold text-muted md:mt-2 md:text-base">
            A senha foi enviada após a confirmação da compra.
          </p>

          <div
            className={`relative mt-3 w-full max-w-[340px] ${erro ? "animate-shake" : ""} md:mt-7 md:max-w-md`}
            onClick={() => campo.current?.focus()}
          >
            <div className="grid grid-cols-6 gap-1.5 md:gap-3">
              {Array.from({ length: TAMANHO }).map((_, index) => {
                const preenchido = index < senha.length;
                const ativo = index === senha.length && !carregando;
                return (
                  <div
                    key={index}
                    className={`grid h-8 place-items-center rounded-md border bg-white text-base font-extrabold leading-none text-ink md:h-14 md:rounded-[1.25rem] md:border-2 md:text-3xl ${
                      erro
                        ? "border-danger"
                        : ativo
                          ? "border-brand"
                          : "border-ink/10"
                    }`}
                  >
                    {preenchido ? "•" : ""}
                  </div>
                );
              })}
            </div>
            {/* Mantém o foco para teclados físicos; a digitação principal é pelo teclado na tela. */}
            <input
              ref={campo}
              value={senha}
              onChange={(event) => aoDigitarTeclado(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") validar(event);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Senha temporária de 6 dígitos"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          {erro ? (
            <p
              className="mt-2 flex w-full max-w-[340px] items-center justify-center gap-1.5 rounded-xl bg-peach px-3 py-2 text-center text-[10px] font-extrabold text-warn md:mt-4 md:max-w-md md:gap-2 md:rounded-2xl md:px-4 md:py-3.5 md:text-base"
              role="alert"
            >
              <IconAlert className="h-4 w-4 shrink-0 md:mt-0.5 md:h-5 md:w-5" />
              {erro}
            </p>
          ) : (
            <p className="mt-2 flex w-full max-w-[340px] items-center justify-center gap-1.5 rounded-xl bg-peach px-3 py-1.5 text-center text-[9px] font-bold text-warn md:mt-4 md:max-w-md md:gap-2 md:rounded-2xl md:px-4 md:py-3.5 md:text-base">
              <IconAlert className="h-4 w-4 shrink-0 md:mt-0.5 md:h-5 md:w-5" />
              A senha é válida para apenas uma retirada.
            </p>
          )}

          <button
            type="button"
            onClick={validar}
            disabled={carregando || senha.length !== TAMANHO}
            className="mt-3 inline-flex h-11 w-full max-w-[340px] items-center justify-center gap-2 rounded-lg bg-brand text-xs font-extrabold text-white shadow-[0_8px_16px_rgba(26,125,69,0.2)] transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50 md:mt-5 md:h-16 md:max-w-md md:rounded-[1.25rem] md:text-lg"
          >
            {carregando ? "Validando..." : "Validar senha"}
            <IconArrowRight />
          </button>
        </div>

        <div className="mb-7 flex w-full flex-col items-center gap-1.5 text-[10px] font-extrabold text-ink/80 md:mb-8 md:gap-2 md:text-base">
          <span className="underline underline-offset-4">
            Problemas com a senha?
          </span>
          <div className="flex items-center gap-2 md:gap-2.5">
            <IconHelp className="h-5 w-5 shrink-0 text-brand md:h-6 md:w-6" />
            <span className="font-bold">Procure um atendente.</span>
          </div>
        </div>
      </div>
    </Screen>
  );
}
