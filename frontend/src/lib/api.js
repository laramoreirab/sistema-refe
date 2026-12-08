const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api").replace(/\/$/, "");
const TOTEM_KEY = process.env.NEXT_PUBLIC_TOTEM_KEY || "";

// Chamada autenticada aos endpoints do totem no backend.
async function requisicao(caminho, { metodo = "GET", corpo } = {}) {
  const resposta = await fetch(`${API_URL}/totem${caminho}`, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      "x-totem-key": TOTEM_KEY,
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    cache: "no-store",
  });
  const dados = await resposta.json().catch(() => ({}));
  return { status: resposta.status, dados };
}

export function validarSenha(senha) {
  return requisicao("/senhas/validar", { metodo: "POST", corpo: { senha } });
}

export function statusDispensacao(dispensacaoId) {
  return requisicao(`/dispensacoes/${dispensacaoId}`);
}

export function ultimaLeituraRfid() {
  return requisicao("/rfid/ultimo");
}
