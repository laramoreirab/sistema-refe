import api from '../config/api';

export const pagamentoService = {
  async criarCobrancaPix({ usuarioId, valorCentavos, tipo }) {
    const response = await api.post('/pagamentos/pix', {
      usuarioId,
      valorCentavos,
      tipo,
    });
    return response.data;
  },

  async simularConfirmacao(pagamentoId) {
    const response = await api.post(`/pagamentos/${pagamentoId}/simular-confirmacao`);
    return response.data;
  },
};