import api from '../config/api';

export const usuarioService = {
  async buscarHome(usuarioId) {
    const response = await api.get(`/usuarios/${usuarioId}/home`);
    return response.data;
  },
};