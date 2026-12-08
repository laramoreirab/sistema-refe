import api from '../config/api';

export const passeService = {
  async gerarToken(usuarioId) {
    const response = await api.post('/passes/gerar', { usuarioId });
    return response.data;
  },
};