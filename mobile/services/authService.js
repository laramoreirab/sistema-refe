import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import api from '../config/api';

async function salvarItem(chave, valor) {
  if (Platform.OS === 'web') {
    localStorage.setItem(chave, valor);
  } else {
    await SecureStore.setItemAsync(chave, valor);
  }
}

async function lerItem(chave) {
  if (Platform.OS === 'web') {
    return localStorage.getItem(chave);
  }
  return await SecureStore.getItemAsync(chave);
}

async function removerItem(chave) {
  if (Platform.OS === 'web') {
    localStorage.removeItem(chave);
  } else {
    await SecureStore.deleteItemAsync(chave);
  }
}

export const authService = {
  async login(email, senha) {
    const response = await api.post('/login', { email, senha });
    const { token, usuario } = response.data;

    if (token) {
      await salvarItem('user_token', token);
    }
    if (usuario) {
      await salvarItem('user_data', JSON.stringify(usuario));
    }

    return response.data;
  },

  async cadastrar(dados) {
    const response = await api.post('/usuarios', dados);
    const { token, usuario } = response.data;

    if (token) {
      await salvarItem('user_token', token);
    }
    if (usuario) {
      await salvarItem('user_data', JSON.stringify(usuario));
    }

    return response.data;
  },

  async getUsuarioLogado() {
    const raw = await lerItem('user_data');
    return raw ? JSON.parse(raw) : null;
  },

  async logout() {
    await removerItem('user_token');
    await removerItem('user_data');
  },
};