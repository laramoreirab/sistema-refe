"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconAlert, IconArrowDown, IconArrowLeft } from "@/components/icons";
import { Screen } from "@/components/screen";
import { SuccessMark } from "@/components/success-mark";
import { statusDispensacao } from "@/lib/api";

const STATUS_FINAIS = new Set(["EXPIRADA", "FALHA", "CANCELADA"]);

export default function SenhaValidadaPage() {
  const router = useRouter();
  const [falha, setFalha] = useState("");

  useEffect(() => {
    const dispensacaoId = new URLSearchParams(window.location.search).get("id");
    if (!dispensacaoId) {
      router.replace("/");
      return;
    }

    let ativo = true;
    async function acompanhar() {
      try {
        const { dados } = await statusDispensacao(dispensacaoId);
        if (!ativo || !dados?.sucesso) return;
        if (dados.status === "ENTREGUE") {
          router.replace("/");
          return;
        }
        if (STATUS_FINAIS.has(dados.status)) {
          setFalha("A retirada não foi concluída. Volte e tente novamente ou procure um atendente.");
        }
      } catch {
        // Backend indisponível: continua aguardando no próximo ciclo.
      }
    }

    acompanhar();
    const intervalo = setInterval(acompanhar, 1500);
    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [router]);

  return (
    <Screen variant="validada">
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-var(--header-h))] w-full max-w-3xl flex-col items-center justify-center px-6 py-10 text-center md:max-w-4xl md:px-10 lg:max-w-5xl">
        {falha ? (
          <>
            <span className="grid h-20 w-20 place-items-center rounded-full bg-peach text-warn md:h-24 md:w-24">
              <IconAlert className="h-10 w-10 md:h-12 md:w-12" />
            </span>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
              Retirada não concluída
            </h1>
            <p className="mt-3 max-w-md text-base font-semibold text-muted md:text-lg">{falha}</p>
            <Link
              href="/senha"
              className="mt-8 inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand px-8 text-base font-extrabold text-white transition hover:bg-brand-dark md:h-16 md:text-lg"
            >
              <IconArrowLeft />
              Tentar novamente
            </Link>
          </>
        ) : (
          <>
            <SuccessMark />
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink md:text-5xl lg:text-6xl">
              Senha validada!
            </h1>
            <p className="mt-2 text-base font-semibold text-muted md:text-xl">
              Sua tag já pode ser retirada.
            </p>

            <div className="mt-8 w-full max-w-xl rounded-[28px] bg-mint px-6 py-8 md:mt-10 md:max-w-2xl md:rounded-[32px] md:px-10 md:py-10 lg:max-w-3xl">
              <p className="text-2xl font-extrabold leading-tight text-ink md:text-3xl lg:text-4xl">
                Retire a tag RFID
                <br />
                na bandeja abaixo.
              </p>
              <IconArrowDown className="mx-auto mt-4 h-10 w-10 text-ink md:h-12 md:w-12" />
            </div>

            <div className="mt-8 w-full max-w-md">
              <p className="text-sm font-bold text-muted md:text-base">
                Aguardando a confirmação da retirada...
              </p>
              <div className="mx-auto mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-ink/10">
                <div className="animate-waitbar h-full w-10 rounded-full bg-brand" />
              </div>
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}
