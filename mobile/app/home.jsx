import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { usuarioService } from '../services/usuarioService';
import { authService } from '../services/authService';
import { pagamentoService } from '../services/pagamentoService';
import { passeService } from '../services/passeService';

export default function HomeScreen() {
  const router = useRouter();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  // Estados do Modal Pix
  const [modalVisivel, setModalVisivel] = useState(false);
  const [valorSelecionado, setValorSelecionado] = useState(710);
  const [cobrancaAtual, setCobrancaAtual] = useState(null);
  const [processandoPix, setProcessandoPix] = useState(false);

  // Estado de geração de token
  const [gerandoToken, setGerandoToken] = useState(false);

  const carregarDados = useCallback(async (isRefresh = false) => {
    try {
      setErro(null);
      if (isRefresh) setAtualizando(true);
      else setCarregando(true);

      const usuarioSalvo = await authService.getUsuarioLogado();

      if (!usuarioSalvo?.id) {
        router.replace('/');
        return;
      }

      const resposta = await usuarioService.buscarHome(usuarioSalvo.id);
      setDados(resposta);
    } catch (err) {
      setErro('Não foi possível carregar os dados da conta.');
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [router]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  async function handleLogout() {
    await authService.logout();
    router.replace('/');
  }

  // Valores dinâmicos conforme perfil (Estudante = R$ 7,10 | Visitante = R$ 16,00)
  const valorUnitarioCentavos =
    dados?.valorUnitarioCentavos ?? (dados?.tipo === 'VISITANTE' ? 1600 : 710);

  const valorUnitarioFormatado = (valorUnitarioCentavos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const opcoesRecarga = [1, 2, 5, 10].map((qtd) => {
    const centavos = qtd * valorUnitarioCentavos;
    return {
      centavos,
      label: `${qtd}x (${(centavos / 100).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      })})`,
    };
  });

  const qtdRefeicoes =
    dados?.refeicoesDisponiveis ??
    Math.floor((dados?.saldoCentavos ?? 0) / valorUnitarioCentavos);

  function abrirModalPix() {
    setCobrancaAtual(null);
    setValorSelecionado(valorUnitarioCentavos);
    setModalVisivel(true);
  }

  async function handleGerarPix() {
    try {
      setProcessandoPix(true);
      const cobranca = await pagamentoService.criarCobrancaPix({
        usuarioId: dados.id,
        valorCentavos: valorSelecionado,
        tipo: 'RECARGA_CREDITO',
      });
      setCobrancaAtual(cobranca);
    } catch (err) {
      const mensagem =
        err?.response?.data?.erro || 'Não foi possível gerar a cobrança Pix.';
      Alert.alert('Erro', mensagem);
    } finally {
      setProcessandoPix(false);
    }
  }

  async function handleConfirmarPixSimulado() {
    if (!cobrancaAtual?.pagamentoId) return;

    try {
      setProcessandoPix(true);
      await pagamentoService.simularConfirmacao(cobrancaAtual.pagamentoId);
      setModalVisivel(false);
      setCobrancaAtual(null);
      await carregarDados(true);
    } catch (err) {
      Alert.alert('Erro', 'Falha ao confirmar o pagamento.');
    } finally {
      setProcessandoPix(false);
    }
  }

  async function handleGerarToken() {
    if (qtdRefeicoes < 1) {
      Alert.alert(
        'Saldo insuficiente',
        `Adicione pelo menos ${valorUnitarioFormatado} via Pix para gerar um token de refeição.`
      );
      return;
    }

    try {
      setGerandoToken(true);
      await passeService.gerarToken(dados.id);
      await carregarDados(true);
    } catch (err) {
      const mensagem = err?.response?.data?.erro || 'Não foi possível gerar o token.';
      Alert.alert('Erro', mensagem);
    } finally {
      setGerandoToken(false);
    }
  }

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color="#1B4332" />
        <Text style={styles.textoSecundario}>Carregando saldo...</Text>
      </View>
    );
  }

  if (erro) {
    return (
      <View style={styles.centralizado}>
        <Text style={styles.textoErro}>{erro}</Text>
        <TouchableOpacity style={styles.botaoPrincipal} onPress={() => carregarDados()}>
          <Text style={styles.textoBotaoPrincipal}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={() => carregarDados(true)} />
        }
      >
        <View style={styles.cabecalho}>
          <View style={styles.linhaTopo}>
            <Text style={styles.marca}>refê.</Text>
            <TouchableOpacity onPress={handleLogout} style={styles.botaoSair}>
              <Text style={styles.textoBotaoSair}>Sair</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.saudacao}>Olá, {dados?.nome}</Text>
          <Text style={styles.subtitulo}>
            {dados?.tipo === 'VISITANTE'
              ? 'Perfil Visitante'
              : dados?.matricula
              ? `Estudante • RA: ${dados.matricula}`
              : 'Perfil Estudante'}
          </Text>
        </View>

        <View style={styles.cardSaldo}>
          <Text style={styles.labelSaldo}>Saldo disponível</Text>
          <Text style={styles.valorSaldo}>{dados?.saldoFormatado ?? 'R$ 0,00'}</Text>

          <View style={styles.rodapeCard}>
            <Text style={styles.infoCarteirinha}>
              {qtdRefeicoes === 1
                ? `Equivale a 1 refeição (${valorUnitarioFormatado})`
                : `Equivale a ${qtdRefeicoes} refeições (${valorUnitarioFormatado} cada)`}
            </Text>
            {dados?.tipo !== 'VISITANTE' && (
              <Text style={[styles.infoCarteirinha, { marginTop: 4 }]}>
                {dados?.carteirinhaAtiva
                  ? `Carteirinha RFID: ${dados.carteirinhaAtiva.uidRfid}`
                  : 'Nenhuma carteirinha ativa vinculada'}
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.botaoGerarToken,
            (qtdRefeicoes < 1 || gerandoToken) && styles.botaoDesabilitado,
          ]}
          onPress={handleGerarToken}
          disabled={qtdRefeicoes < 1 || gerandoToken}
        >
          <Text style={styles.textoBotaoToken}>
            {gerandoToken
              ? 'Gerando token...'
              : `Gerar token de refeição (${qtdRefeicoes} disponível${qtdRefeicoes === 1 ? '' : 'is'})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.botaoRecarga} onPress={abrirModalPix}>
          <Text style={styles.textoBotaoRecarga}>Adicionar créditos via Pix</Text>
        </TouchableOpacity>

        {dados?.passesAtivos?.length > 0 && (
          <View style={styles.secaoTokens}>
            <Text style={styles.tituloSecao}>Tokens ativos para catraca / totem</Text>
            {dados.passesAtivos.map((passe) => (
              <View key={passe.id} style={styles.cardPasse}>
                <View style={styles.infoPasseTexto}>
                  <Text style={styles.labelPasse}>Código do token</Text>
                  <Text style={styles.codigoPasse}>{passe.senha}</Text>
                  <Text style={styles.validadePasse}>
                    Válido até{' '}
                    {new Date(passe.expiraEm).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>

                <Image
                  source={{
                    uri: `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                      passe.senha
                    )}`,
                  }}
                  style={styles.qrCodeImagem}
                />
              </View>
            ))}
          </View>
        )}

        <View style={styles.secaoExtrato}>
          <Text style={styles.tituloSecao}>Últimas movimentações</Text>

          {dados?.movimentacoes?.length > 0 ? (
            dados.movimentacoes.map((item) => (
              <View key={item.id} style={styles.itemExtrato}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.descricaoExtrato}>
                    {item.descricao || 'Movimentação'}
                  </Text>
                  <Text style={styles.dataExtrato}>
                    {new Date(item.criadoEm).toLocaleDateString('pt-BR')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.valorExtrato,
                    item.valorCentavos < 0 && { color: '#B91C1C' },
                  ]}
                >
                  {item.valorCentavos >= 0 ? '+ ' : '- '}
                  {(Math.abs(item.valorCentavos) / 100).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.textoVazio}>Nenhuma recarga registrada ainda.</Text>
          )}
        </View>
      </ScrollView>

      {/* Modal de Recarga / Pagamento Pix */}
      <Modal
        visible={modalVisivel}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisivel(false)}
      >
        <View style={styles.overlayModal}>
          <View style={styles.cardModal}>
            <View style={styles.topoModal}>
              <Text style={styles.tituloModal}>Recarga via Pix</Text>
              <TouchableOpacity onPress={() => setModalVisivel(false)}>
                <Text style={styles.fecharModal}>Fechar</Text>
              </TouchableOpacity>
            </View>

            {!cobrancaAtual ? (
              <>
                <Text style={styles.subtituloModal}>
                  Escolha a quantidade de refeições ({valorUnitarioFormatado} cada):
                </Text>
                <View style={styles.gradeValores}>
                  {opcoesRecarga.map((opcao) => {
                    const ativo = valorSelecionado === opcao.centavos;
                    return (
                      <TouchableOpacity
                        key={opcao.centavos}
                        style={[styles.chipValor, ativo && styles.chipValorAtivo]}
                        onPress={() => setValorSelecionado(opcao.centavos)}
                      >
                        <Text style={[styles.textoChip, ativo && styles.textoChipAtivo]}>
                          {opcao.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.botaoConfirmar}
                  onPress={handleGerarPix}
                  disabled={processandoPix}
                >
                  <Text style={styles.textoBotaoConfirmar}>
                    {processandoPix ? 'Gerando Pix...' : 'Gerar código Pix'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.subtituloModal}>Código Pix Copia e Cola gerado:</Text>
                <View style={styles.caixaCodigoPix}>
                  <Text style={styles.textoCodigoPix} numberOfLines={3}>
                    {cobrancaAtual.pixCopiaECola}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.botaoSimular}
                  onPress={handleConfirmarPixSimulado}
                  disabled={processandoPix}
                >
                  <Text style={styles.textoBotaoSimular}>
                    {processandoPix
                      ? 'Confirmando no banco...'
                      : 'Simular pagamento confirmado'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F5EE' },
  conteudo: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  centralizado: {
    flex: 1,
    backgroundColor: '#F7F5EE',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cabecalho: { marginBottom: 24 },
  linhaTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  marca: { fontSize: 28, fontWeight: '800', color: '#18181B' },
  botaoSair: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#E4E4E7',
  },
  textoBotaoSair: { fontSize: 13, fontWeight: '600', color: '#18181B' },
  saudacao: { fontSize: 20, fontWeight: '700', color: '#18181B' },
  subtitulo: { fontSize: 14, color: '#52525B', marginTop: 2 },
  cardSaldo: {
    backgroundColor: '#1B4332',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
  },
  labelSaldo: { color: '#D8F3DC', fontSize: 14, marginBottom: 6 },
  valorSaldo: { color: '#FFFFFF', fontSize: 36, fontWeight: '800' },
  rodapeCard: {
    marginTop: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
  },
  infoCarteirinha: { color: '#B7E4C7', fontSize: 13 },
  botaoGerarToken: {
    backgroundColor: '#1B4332',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  botaoDesabilitado: {
    opacity: 0.45,
  },
  textoBotaoToken: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  botaoRecarga: {
    backgroundColor: '#F4C430',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  textoBotaoRecarga: { color: '#18181B', fontWeight: '700', fontSize: 16 },
  secaoTokens: {
    marginTop: 24,
  },
  cardPasse: {
    backgroundColor: '#FEF08A',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EAB308',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoPasseTexto: {
    flex: 1,
    paddingRight: 12,
  },
  labelPasse: { fontSize: 13, fontWeight: '600', color: '#713F12' },
  codigoPasse: {
    fontSize: 24,
    fontWeight: '800',
    color: '#18181B',
    letterSpacing: 2,
    marginTop: 4,
  },
  validadePasse: {
    fontSize: 12,
    color: '#713F12',
    marginTop: 6,
  },
  qrCodeImagem: {
    width: 84,
    height: 84,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  secaoExtrato: {
    marginTop: 24,
  },
  tituloSecao: {
    fontSize: 16,
    fontWeight: '700',
    color: '#18181B',
    marginBottom: 12,
  },
  itemExtrato: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4E4E7',
  },
  descricaoExtrato: {
    fontSize: 14,
    fontWeight: '600',
    color: '#18181B',
  },
  dataExtrato: {
    fontSize: 12,
    color: '#71717A',
    marginTop: 2,
  },
  valorExtrato: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1B4332',
  },
  textoVazio: {
    fontSize: 14,
    color: '#71717A',
  },
  botaoPrincipal: {
    backgroundColor: '#1B4332',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 12,
  },
  textoBotaoPrincipal: { color: '#FFFFFF', fontWeight: '600' },
  textoSecundario: { marginTop: 12, color: '#52525B' },
  textoErro: { color: '#B91C1C', textAlign: 'center', fontSize: 15 },
  overlayModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  cardModal: {
    backgroundColor: '#F7F5EE',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  topoModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tituloModal: { fontSize: 20, fontWeight: '800', color: '#18181B' },
  fecharModal: { fontSize: 15, fontWeight: '600', color: '#52525B' },
  subtituloModal: { fontSize: 14, color: '#52525B', marginBottom: 12 },
  gradeValores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  chipValor: {
    width: '48%',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D4D4D8',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  chipValorAtivo: {
    borderColor: '#1B4332',
    backgroundColor: '#D8F3DC',
  },
  textoChip: { fontSize: 16, fontWeight: '700', color: '#18181B' },
  textoChipAtivo: { color: '#1B4332' },
  botaoConfirmar: {
    backgroundColor: '#1B4332',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  textoBotaoConfirmar: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  caixaCodigoPix: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D4D4D8',
    marginBottom: 16,
  },
  textoCodigoPix: { fontSize: 12, color: '#3F3F46', fontFamily: 'monospace' },
  botaoSimular: {
    backgroundColor: '#F4C430',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  textoBotaoSimular: { color: '#18181B', fontWeight: '800', fontSize: 16 },
});