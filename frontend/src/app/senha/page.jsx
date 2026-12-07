"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconAlert, IconArrowLeft, IconArrowRight, IconDelete, IconHelp, IconLock } from "@/components/icons";
import { Screen } from "@/components/screen";
import { validarSenha } from "@/lib/api";

const TAMANHO = 6;
const TECLADO = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "DEL"];

export default function SenhaPage() {
  const router = useRouter();
  const campo = useRef(null);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  function digitar(digito) {
    if (carregando || senha.length >= TAMANHO) return;
    setSenha((atual) => atual + digito);
    if (erro) setErro("");
  }

  function apagar() {
    if (carregando) return;
    setSenha((atual) => atual.slice(0, -1));
    if (erro) setErro("");
  }

  function limpar() {
    if (carregando) return;
    setSenha("");
    if (erro) setErro("");
  }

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

  function pressionarTecla(tecla) {
    if (tecla === "C") return limpar();
    if (tecla === "DEL") return apagar();
    digitar(tecla);
  }

  return (
    <Screen variant="senha">
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-var(--header-h))] w-full max-w-xl flex-col px-5 py-5 md:max-w-2xl md:px-8 md:py-6">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 rounded-full px-1 py-2 text-base font-extrabold text-ink md:text-lg"
        >
          <IconArrowLeft />
          Voltar
        </Link>

        <div className="flex flex-1 flex-col items-center justify-center pb-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-brand shadow-sm md:h-20 md:w-20">
            <IconLock className="h-8 w-8 md:h-9 md:w-9" />
          </span>
          <h1 className="mt-5 text-center text-2xl font-extrabold tracking-tight text-ink md:text-4xl">
            Digite sua senha temporária
          </h1>
          <p className="mt-2 max-w-md text-center text-sm font-semibold text-muted md:text-base">
            A senha foi enviada após a confirmação da compra.
          </p>

          <div
            className={`relative mt-7 w-full max-w-md ${erro ? "animate-shake" : ""}`}
            onClick={() => campo.current?.focus()}
          >
            <div className="grid grid-cols-6 gap-2 md:gap-3">
              {Array.from({ length: TAMANHO }).map((_, index) => {
                const preenchido = index < senha.length;
                const ativo = index === senha.length && !carregando;
                return (
                  <div
                    key={index}
                    className={`grid h-12 place-items-center rounded-2xl border-2 bg-white text-2xl font-extrabold leading-none text-ink shadow-sm md:h-14 md:rounded-[1.25rem] md:text-3xl ${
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
            <p className="mt-4 flex max-w-md items-center justify-center gap-2 rounded-2xl bg-peach px-4 py-3 text-center text-sm font-extrabold text-warn md:text-base" role="alert">
              <IconAlert className="shrink-0" />
              {erro}
            </p>
          ) : (
            <p className="mt-4 flex w-full max-w-md items-center justify-center gap-2 rounded-2xl bg-peach px-4 py-3 text-center text-sm font-bold text-warn md:py-3.5 md:text-base">
              <IconAlert className="mt-0.5 shrink-0" />
              A senha é válida para apenas uma retirada.
            </p>
          )}

          <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-2.5 md:mt-7 md:gap-3">
            {TECLADO.map((tecla) => {
              const utilitaria = tecla === "C" || tecla === "DEL";
              return (
                <button
                  key={tecla}
                  type="button"
                  onClick={() => pressionarTecla(tecla)}
                  disabled={carregando}
                  className={`grid h-12 place-items-center rounded-2xl text-xl font-extrabold shadow-sm transition active:scale-95 disabled:opacity-50 md:h-14 md:text-2xl ${
                    utilitaria
                      ? "bg-peach text-warn"
                      : "bg-white text-ink hover:bg-mint"
                  }`}
                  aria-label={tecla === "C" ? "Limpar" : tecla === "DEL" ? "Apagar" : `Dígito ${tecla}`}
                >
                  {tecla === "C" ? "C" : tecla === "DEL" ? <IconDelete className="h-6 w-6 md:h-7 md:w-7" /> : tecla}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={validar}
            disabled={carregando || senha.length !== TAMANHO}
            className="mt-5 inline-flex h-14 w-full max-w-md items-center justify-center gap-2 rounded-2xl bg-brand text-base font-extrabold text-white shadow-[0_12px_24px_rgba(26,125,69,0.25)] transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50 md:h-16 md:rounded-[1.25rem] md:text-lg"
          >
            {carregando ? "Validando..." : "Validar senha"}
            <IconArrowRight />
          </button>
        </div>

        <p className="mb-8 flex items-center justify-center gap-2 text-center text-sm font-bold text-muted md:text-base">
          <IconHelp className="text-brand" />
          <span>
            Problemas com a senha?
            <span className="mt-0.5 block font-semibold">Procure um atendente.</span>
          </span>
        </p>
      </div>
    </Screen>
  );
}
