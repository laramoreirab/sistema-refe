import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authService } from '../services/authService';

export default function CadastroScreen() {
  const router = useRouter();
  const [tipo, setTipo] = useState('ESTUDANTE');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleCadastro() {
    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios.');
      return;
    }

    if (tipo === 'ESTUDANTE' && !matricula.trim()) {
      Alert.alert('Atenção', 'Informe o número da sua matrícula (RA).');
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert('Atenção', 'As senhas digitadas não coincidem.');
      return;
    }

    try {
      setCarregando(true);
      await authService.cadastrar({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senha,
        tipo,
        matricula: tipo === 'ESTUDANTE' ? matricula.trim() : null,
      });

      router.replace('/home');
    } catch (err) {
      const mensagem =
        err?.response?.data?.erro || 'Não foi possível concluir o cadastro.';
      Alert.alert('Erro', mensagem);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.marca}>refê.</Text>
        <Text style={styles.titulo}>Criar conta</Text>
        <Text style={styles.subtitulo}>
          Selecione seu perfil para configurar o valor das refeições
        </Text>

        <View style={styles.seletorTipo}>
          <TouchableOpacity
            style={[
              styles.opcaoTipo,
              tipo === 'ESTUDANTE' && styles.opcaoTipoAtiva,
            ]}
            onPress={() => setTipo('ESTUDANTE')}
          >
            <Text
              style={[
                styles.textoOpcaoTipo,
                tipo === 'ESTUDANTE' && styles.textoOpcaoTipoAtivo,
              ]}
            >
              Estudante
            </Text>
            <Text style={styles.precoOpcaoTipo}>R$ 7,10 / refeição</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.opcaoTipo,
              tipo === 'VISITANTE' && styles.opcaoTipoAtiva,
            ]}
            onPress={() => setTipo('VISITANTE')}
          >
            <Text
              style={[
                styles.textoOpcaoTipo,
                tipo === 'VISITANTE' && styles.textoOpcaoTipoAtivo,
              ]}
            >
              Visitante
            </Text>
            <Text style={styles.precoOpcaoTipo}>R$ 16,00 / refeição</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Nome completo</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Murilo Peres"
          value={nome}
          onChangeText={setNome}
        />

        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          placeholder="seu@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        {tipo === 'ESTUDANTE' && (
          <>
            <Text style={styles.label}>Matrícula (RA)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 11202412345"
              keyboardType="numeric"
              value={matricula}
              onChangeText={setMatricula}
            />
          </>
        )}

        <Text style={styles.label}>Senha</Text>
        <TextInput
          style={styles.input}
          placeholder="Crie uma senha"
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />

        <Text style={styles.label}>Confirmar senha</Text>
        <TextInput
          style={styles.input}
          placeholder="Digite a senha novamente"
          secureTextEntry
          value={confirmarSenha}
          onChangeText={setConfirmarSenha}
        />

        <TouchableOpacity
          style={styles.botaoPrincipal}
          onPress={handleCadastro}
          disabled={carregando}
        >
          <Text style={styles.textoBotaoPrincipal}>
            {carregando ? 'Cadastrando...' : 'Concluir cadastro'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkVoltar}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.textoLink}>Já tem conta? Entrar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F5EE' },
  conteudo: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  marca: { fontSize: 32, fontWeight: '800', color: '#18181B', marginBottom: 8 },
  titulo: { fontSize: 24, fontWeight: '700', color: '#18181B' },
  subtitulo: { fontSize: 14, color: '#52525B', marginTop: 4, marginBottom: 20 },
  seletorTipo: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  opcaoTipo: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#D4D4D8',
  },
  opcaoTipoAtiva: {
    borderColor: '#1B4332',
    backgroundColor: '#D8F3DC',
  },
  textoOpcaoTipo: { fontSize: 16, fontWeight: '700', color: '#18181B' },
  textoOpcaoTipoAtivo: { color: '#1B4332' },
  precoOpcaoTipo: { fontSize: 12, color: '#52525B', marginTop: 4 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#18181B',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4D4D8',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#18181B',
  },
  botaoPrincipal: {
    backgroundColor: '#1B4332',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  textoBotaoPrincipal: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  linkVoltar: { marginTop: 18, alignItems: 'center' },
  textoLink: { color: '#1B4332', fontWeight: '600', fontSize: 14 },
});