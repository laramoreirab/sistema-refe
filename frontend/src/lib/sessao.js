export const CHAVE_ALUNO = "refe:aluno";
export const CHAVE_ULTIMA_LEITURA = "refe:rfid-recebido-em";

export function salvarAluno(aluno) {
  try {
    sessionStorage.setItem(CHAVE_ALUNO, JSON.stringify(aluno));
  } catch {}
}

export function lerAluno() {
  try {
    const bruto = sessionStorage.getItem(CHAVE_ALUNO);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function formatarReais(centavos) {
  return (Math.abs(centavos ?? 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatarData(iso) {
  if (!iso) return "";
  const data = new Date(iso);
  return data.toLocaleDateString("pt-BR");
}
