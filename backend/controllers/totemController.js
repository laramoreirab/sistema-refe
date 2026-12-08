import { ApiError } from '../dev-utils/ApiError.js';
import { prepararRetirada, confirmarEntrega } from '../models/TotemModel.js';
import { publicarComandoTotem, obterUltimaLeituraRfid } from '../config/mqtt.js';
import prisma from '../config/prisma.js';

// Converte motivos do model em códigos HTTP claros para o cliente do totem.
const statusPorMotivo = {
  SENHA_INVALIDA: 404,
  PAGAMENTO_NAO_CONFIRMADO: 409,
  SENHA_JA_UTILIZADA: 409,
  SENHA_EXPIRADA: 410,
  PASSE_EM_OUTRO_TOTEM: 409,
  SEM_TAG_DISPONIVEL: 409,
  DISPENSACAO_NAO_ENCONTRADA: 404,
  UID_DA_TAG_DIFERENTE: 409,
  DISPENSACAO_INVALIDA: 409,
};

class TotemController {
  // Valida a senha, reserva uma tag e envia a ordem de liberação pelo MQTT.
  static async validarSenha(req, res, next) {
    try {
      const { senha } = req.body;
      if (!/^\d{6}$/.test(String(senha ?? ''))) {
        throw ApiError.validacao('A senha deve conter 6 dígitos.');
      }

      const resultado = await prepararRetirada(String(senha), req.totem.id, req.ip);
      if (!resultado.ok) {
        return res.status(statusPorMotivo[resultado.motivo] ?? 409).json({
          sucesso: false,
          motivo: resultado.motivo,
          mensagem: mensagemPorMotivo(resultado.motivo),
        });
      }

      // O ESP32 executa a liberação e depois confirma o UID pelo fluxo RFID MQTT.
      const comando = {
        acao: 'LIBERAR_TAG',
        dispensacaoId: resultado.dispensacao.id,
        posicao: resultado.dispensacao.tag.posicao,
        uidEsperado: resultado.dispensacao.tag.uidRfid,
        expiraEm: resultado.dispensacao.expiraEm,
      };
      try {
        await publicarComandoTotem(req.totem.id, comando);
      } catch {
        throw new ApiError('Não foi possível enviar o comando ao totem. Verifique a conexão MQTT.', 503);
      }

      return res.json({
        sucesso: true,
        mensagem: 'Senha válida. Retire a tag RFID na bandeja.',
        dispensacaoId: resultado.dispensacao.id,
        comando,
      });
    } catch (erro) {
      return next(erro);
    }
  }

  // Devolve à tela do totem o resultado da última carteirinha lida pelo RFID.
  static async ultimaLeituraRfid(req, res, next) {
    try {
      const leitura = obterUltimaLeituraRfid(req.totem.id);
      if (!leitura) {
        return res.json({ sucesso: true, disponivel: false });
      }
      return res.json({ sucesso: true, disponivel: true, leitura });
    } catch (erro) {
      return next(erro);
    }
  }

  // Informa o andamento da dispensação para a tela aguardar a entrega da tag.
    // Informa o andamento da dispensação para a tela aguardar a entrega da tag.
  static async statusDispensacao(req, res, next) {
    try {
      const dispensacao = await prisma.dispensacao.findUnique({
        where: { id: req.params.id },
        select: { id: true, status: true, expiraEm: true, totemId: true, tagId: true },
      });
      if (!dispensacao || dispensacao.totemId !== req.totem.id) {
        throw ApiError.naoEncontrado('Dispensação');
      }

      // Prazo vencido: encerra a retirada e devolve o cartão ao estoque.
      const abertas = ['SOLICITADA', 'TAG_RESERVADA', 'ENVIADA_AO_TOTEM', 'LIBERANDO'];
      if (abertas.includes(dispensacao.status) && dispensacao.expiraEm <= new Date()) {
        await prisma.$transaction(async (tx) => {
          const { count } = await tx.dispensacao.updateMany({
            where: { id: dispensacao.id, status: { in: abertas } },
            data: { status: 'EXPIRADA' },
          });
          if (!count) return;
          dispensacao.status = 'EXPIRADA';
          if (dispensacao.tagId) {
            await tx.tag.updateMany({
              where: { id: dispensacao.tagId, status: 'RESERVADA' },
              data: { status: 'DISPONIVEL' },
            });
          }
        });
      }

      return res.json({
        sucesso: true,
        dispensacaoId: dispensacao.id,
        status: dispensacao.status,
        expiraEm: dispensacao.expiraEm,
      });
    } catch (erro) {
      return next(erro);
    }
  }

  // Confirma a entrega pelo HTTP quando o dispositivo não envia a leitura via MQTT.
  static async confirmarEntrega(req, res, next) {
    try {
      const { dispensacaoId, uidRfid } = req.body;
      if (!dispensacaoId || !uidRfid) {
        throw ApiError.validacao('Informe a dispensação e o UID RFID lido.');
      }
      const resultado = await confirmarEntrega(dispensacaoId, String(uidRfid).trim(), req.totem.id);
      if (!resultado.ok) {
        return res.status(statusPorMotivo[resultado.motivo] ?? 409).json({
          sucesso: false,
          motivo: resultado.motivo,
          mensagem: mensagemPorMotivo(resultado.motivo),
        });
      }
      return res.json({ sucesso: true, dispensacaoId, status: 'ENTREGUE' });
    } catch (erro) {
      return next(erro);
    }
  }
}

// Traduz os estados do passe e do dispenser em mensagens simples para o totem.
function mensagemPorMotivo(motivo) {
  const mensagens = {
    SENHA_INVALIDA: 'Senha não encontrada.',
    PAGAMENTO_NAO_CONFIRMADO: 'A compra ainda não foi confirmada.',
    SENHA_JA_UTILIZADA: 'Esta senha já foi utilizada.',
    SENHA_EXPIRADA: 'Esta senha expirou ou foi cancelada.',
    PASSE_EM_OUTRO_TOTEM: 'Esta senha já tem uma retirada em andamento em outro totem.',
    SEM_TAG_DISPONIVEL: 'Não há cartões disponíveis neste totem.',
    DISPENSACAO_NAO_ENCONTRADA: 'Dispensação não encontrada.',
    UID_DA_TAG_DIFERENTE: 'O cartão lido não corresponde ao cartão reservado.',
    DISPENSACAO_INVALIDA: 'Esta dispensação não pode ser confirmada.',
  };
  return mensagens[motivo] ?? 'Não foi possível concluir a operação.';
}

export default TotemController;
