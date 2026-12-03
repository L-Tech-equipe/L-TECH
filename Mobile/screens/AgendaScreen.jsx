
import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    Modal,
    Alert,
    ActivityIndicator,
    RefreshControl
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import api from '../src/services/api';

const MESES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril',
    'Maio', 'Junho', 'Julho', 'Agosto',
    'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function dataLocal(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');

    return `${ano}-${mes}-${dia}`;
}

function formatarData(data) {
    if (!data) return '';

    const [ano, mes, dia] = data.split('-');

    return `${dia}/${mes}/${ano}`;
}

export default function AgendaScreen() {
    const hoje = new Date();

    const [eventos, setEventos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [atualizando, setAtualizando] = useState(false);

    const [mesAtual, setMesAtual] = useState(
        new Date(hoje.getFullYear(), hoje.getMonth(), 1)
    );

    const [dataSelecionada, setDataSelecionada] = useState(
        dataLocal(hoje)
    );

    const [modalVisivel, setModalVisivel] = useState(false);
    const [titulo, setTitulo] = useState('');
    const [descricao, setDescricao] = useState('');
    const [dataFormulario, setDataFormulario] = useState(
        dataLocal(hoje)
    );

    const [salvando, setSalvando] = useState(false);

    const carregarEventos = async (mostrarLoading = true) => {
        try {
            if (mostrarLoading) {
                setCarregando(true);
            }

            const resposta = await api.get('/agenda');

            if (resposta.data.sucesso) {
                setEventos(resposta.data.eventos || []);
            } else {
                Alert.alert(
                    'Erro',
                    resposta.data.mensagem || 'Não foi possível carregar a agenda.'
                );
            }
        } catch (error) {
            console.log('ERRO AGENDA:', error.response?.data || error.message);

            Alert.alert(
                'Erro',
                'Não foi possível carregar os compromissos. Verifique o servidor.'
            );
        } finally {
            setCarregando(false);
            setAtualizando(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            carregarEventos();
        }, [])
    );

    const mudarMes = (quantidade) => {
        setMesAtual(
            new Date(
                mesAtual.getFullYear(),
                mesAtual.getMonth() + quantidade,
                1
            )
        );
    };

    const abrirCadastro = () => {
        setTitulo('');
        setDescricao('');
        setDataFormulario(dataSelecionada);
        setModalVisivel(true);
    };

    const salvarEvento = async () => {
        if (!titulo.trim()) {
            Alert.alert('Atenção', 'Informe o título do compromisso.');
            return;
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dataFormulario)) {
            Alert.alert(
                'Atenção',
                'Informe a data no formato AAAA-MM-DD.'
            );
            return;
        }

        try {
            setSalvando(true);

            const resposta = await api.post('/agenda', {
                titulo: titulo.trim(),
                descricao: descricao.trim(),
                data_evento: dataFormulario
            });

            if (resposta.data.sucesso) {
                setModalVisivel(false);
                setDataSelecionada(dataFormulario);

                const [ano, mes, dia] = dataFormulario.split('-');

                setMesAtual(
                    new Date(Number(ano), Number(mes) - 1, 1)
                );

                await carregarEventos(false);

                Alert.alert(
                    'Sucesso',
                    'Compromisso cadastrado com sucesso!'
                );
            }
        } catch (error) {
            console.log('ERRO AO SALVAR:', error.response?.data || error.message);

            Alert.alert(
                'Erro',
                error.response?.data?.mensagem ||
                'Não foi possível cadastrar o compromisso.'
            );
        } finally {
            setSalvando(false);
        }
    };

    const excluirEvento = (id) => {
        Alert.alert(
            'Excluir compromisso',
            'Deseja realmente excluir este compromisso?',
            [
                {
                    text: 'Cancelar',
                    style: 'cancel'
                },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const resposta = await api.delete(`/agenda/${id}`);

                            if (resposta.data.sucesso) {
                                await carregarEventos(false);

                                Alert.alert(
                                    'Sucesso',
                                    'Compromisso excluído.'
                                );
                            }
                        } catch (error) {
                            console.log(
                                'ERRO AO EXCLUIR:',
                                error.response?.data || error.message
                            );

                            Alert.alert(
                                'Erro',
                                'Não foi possível excluir o compromisso.'
                            );
                        }
                    }
                }
            ]
        );
    };

    const gerarCalendario = () => {
        const ano = mesAtual.getFullYear();
        const mes = mesAtual.getMonth();

        const primeiroDia = new Date(ano, mes, 1).getDay();
        const quantidadeDias = new Date(ano, mes + 1, 0).getDate();

        const dias = [];

        for (let i = 0; i < primeiroDia; i++) {
            dias.push(null);
        }

        for (let dia = 1; dia <= quantidadeDias; dia++) {
            dias.push(dia);
        }

        return dias;
    };

    const eventosDoDia = eventos.filter(
        evento => evento.data_evento === dataSelecionada
    );

    const temEvento = (dia) => {
        if (!dia) return false;

        const data = dataLocal(
            new Date(
                mesAtual.getFullYear(),
                mesAtual.getMonth(),
                dia
            )
        );

        return eventos.some(
            evento => evento.data_evento === data
        );
    };

    const diasCalendario = gerarCalendario();

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={atualizando}
                        onRefresh={() => {
                            setAtualizando(true);
                            carregarEventos(false);
                        }}
                        tintColor="#3B82F6"
                    />
                }
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.tituloPrincipal}>Agenda</Text>
                        <Text style={styles.subtitulo}>
                            Organize seus compromissos
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.botaoAdicionar}
                        onPress={abrirCadastro}
                    >
                        <Text style={styles.textoBotaoAdicionar}>+ Novo</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.calendario}>
                    <View style={styles.navegacao}>
                        <TouchableOpacity
                            style={styles.botaoMes}
                            onPress={() => mudarMes(-1)}
                        >
                            <Text style={styles.seta}>‹</Text>
                        </TouchableOpacity>

                        <Text style={styles.nomeMes}>
                            {MESES[mesAtual.getMonth()]} {mesAtual.getFullYear()}
                        </Text>

                        <TouchableOpacity
                            style={styles.botaoMes}
                            onPress={() => mudarMes(1)}
                        >
                            <Text style={styles.seta}>›</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.grade}>
                        {DIAS.map((dia, index) => (
                            <View key={index} style={styles.celulaDiaSemana}>
                                <Text style={styles.textoDiaSemana}>
                                    {dia}
                                </Text>
                            </View>
                        ))}

                        {diasCalendario.map((dia, index) => {
                            if (!dia) {
                                return (
                                    <View
                                        key={`vazio-${index}`}
                                        style={styles.celula}
                                    />
                                );
                            }

                            const data = dataLocal(
                                new Date(
                                    mesAtual.getFullYear(),
                                    mesAtual.getMonth(),
                                    dia
                                )
                            );

                            const selecionado = data === dataSelecionada;
                            const hojeSelecionado = data === dataLocal(hoje);
                            const possuiEvento = temEvento(dia);

                            return (
                                <TouchableOpacity
                                    key={data}
                                    style={[
                                        styles.celula,
                                        selecionado && styles.diaSelecionado,
                                        hojeSelecionado && !selecionado && styles.diaHoje
                                    ]}
                                    onPress={() => setDataSelecionada(data)}
                                >
                                    <Text
                                        style={[
                                            styles.numeroDia,
                                            selecionado && styles.numeroDiaSelecionado
                                        ]}
                                    >
                                        {dia}
                                    </Text>

                                    {possuiEvento && (
                                        <View style={styles.pontoEvento} />
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.legenda}>
                        <View style={styles.pontoEvento} />
                        <Text style={styles.textoLegenda}>
                            Dia com compromisso
                        </Text>
                    </View>
                </View>

                <View style={styles.secaoEventos}>
                    <View style={styles.tituloSecao}>
                        <View>
                            <Text style={styles.tituloEventos}>
                                Compromissos
                            </Text>

                            <Text style={styles.dataEventos}>
                                {formatarData(dataSelecionada)}
                            </Text>
                        </View>

                        <Text style={styles.contador}>
                            {eventosDoDia.length}
                        </Text>
                    </View>

                    {carregando ? (
                        <ActivityIndicator
                            size="large"
                            color="#3B82F6"
                            style={styles.loading}
                        />
                    ) : eventosDoDia.length === 0 ? (
                        <View style={styles.vazio}>
                            <Text style={styles.iconeVazio}>📅</Text>
                            <Text style={styles.textoVazio}>
                                Nenhum compromisso nesta data.
                            </Text>

                            <TouchableOpacity onPress={abrirCadastro}>
                                <Text style={styles.linkVazio}>
                                    + Adicionar compromisso
                                </Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        eventosDoDia.map(evento => (
                            <View
                                key={evento.idagenda}
                                style={styles.cardEvento}
                            >
                                <View style={styles.linhaEvento}>
                                    <View style={styles.indicadorEvento} />

                                    <View style={styles.conteudoEvento}>
                                        <Text style={styles.tituloEvento}>
                                            {evento.titulo}
                                        </Text>

                                        {!!evento.descricao && (
                                            <Text style={styles.descricaoEvento}>
                                                {evento.descricao}
                                            </Text>
                                        )}

                                        <Text style={styles.dataCard}>
                                            {formatarData(evento.data_evento)}
                                        </Text>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.botaoExcluir}
                                        onPress={() => excluirEvento(evento.idagenda)}
                                    >
                                        <Text style={styles.textoExcluir}>
                                            Excluir
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            <Modal
                visible={modalVisivel}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisivel(false)}
            >
                <View style={styles.fundoModal}>
                    <View style={styles.modal}>
                        <View style={styles.cabecalhoModal}>
                            <Text style={styles.tituloModal}>
                                Novo compromisso
                            </Text>

                            <TouchableOpacity
                                onPress={() => setModalVisivel(false)}
                            >
                                <Text style={styles.fecharModal}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.label}>Título</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Nome do compromisso"
                            placeholderTextColor="#94A3B8"
                            value={titulo}
                            onChangeText={setTitulo}
                        />

                        <Text style={styles.label}>Descrição</Text>

                        <TextInput
                            style={[styles.input, styles.inputDescricao]}
                            placeholder="Detalhes do compromisso"
                            placeholderTextColor="#94A3B8"
                            value={descricao}
                            onChangeText={setDescricao}
                            multiline
                            textAlignVertical="top"
                        />

                        <Text style={styles.label}>
                            Data (AAAA-MM-DD)
                        </Text>

                        <TextInput
                            style={styles.input}
                            placeholder="2026-11-19"
                            placeholderTextColor="#94A3B8"
                            value={dataFormulario}
                            onChangeText={setDataFormulario}
                            maxLength={10}
                        />

                        <TouchableOpacity
                            style={[
                                styles.botaoSalvar,
                                salvando && styles.botaoDesabilitado
                            ]}
                            onPress={salvarEvento}
                            disabled={salvando}
                        >
                            {salvando ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.textoSalvar}>
                                    Salvar compromisso
                                </Text>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.botaoCancelar}
                            onPress={() => setModalVisivel(false)}
                        >
                            <Text style={styles.textoCancelar}>
                                Cancelar
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
        paddingHorizontal: 18
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 22,
        marginBottom: 24
    },

    tituloPrincipal: {
        color: '#FFFFFF',
        fontSize: 27,
        fontWeight: 'bold'
    },

    subtitulo: {
        color: '#94A3B8',
        fontSize: 13,
        marginTop: 5
    },

    botaoAdicionar: {
        backgroundColor: '#2563EB',
        paddingHorizontal: 17,
        paddingVertical: 12,
        borderRadius: 10
    },

    textoBotaoAdicionar: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 13
    },

    calendario: {
        backgroundColor: '#1E293B',
        borderRadius: 17,
        padding: 16,
        marginBottom: 25
    },

    navegacao: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20
    },

    nomeMes: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold'
    },

    botaoMes: {
        backgroundColor: '#334155',
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center'
    },

    seta: {
        color: '#FFFFFF',
        fontSize: 28,
        marginTop: -4
    },

    grade: {
        flexDirection: 'row',
        flexWrap: 'wrap'
    },

    celulaDiaSemana: {
        width: '14.2857%',
        height: 35,
        alignItems: 'center',
        justifyContent: 'center'
    },

    textoDiaSemana: {
        color: '#94A3B8',
        fontWeight: 'bold',
        fontSize: 12
    },

    celula: {
        width: '14.2857%',
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
        marginVertical: 2
    },

    numeroDia: {
        color: '#E2E8F0',
        fontSize: 14,
        fontWeight: '600'
    },

    diaSelecionado: {
        backgroundColor: '#2563EB'
    },

    diaHoje: {
        borderWidth: 1,
        borderColor: '#3B82F6'
    },

    numeroDiaSelecionado: {
        color: '#FFFFFF',
        fontWeight: 'bold'
    },

    pontoEvento: {
        width: 5,
        height: 5,
        borderRadius: 5,
        backgroundColor: '#38BDF8',
        marginTop: 3
    },

    legenda: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        gap: 8
    },

    textoLegenda: {
        color: '#94A3B8',
        fontSize: 11
    },

    secaoEventos: {
        marginBottom: 30
    },

    tituloSecao: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15
    },

    tituloEventos: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold'
    },

    dataEventos: {
        color: '#94A3B8',
        fontSize: 13,
        marginTop: 4
    },

    contador: {
        color: '#FFFFFF',
        backgroundColor: '#2563EB',
        overflow: 'hidden',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
        fontWeight: 'bold'
    },

    loading: {
        marginTop: 35
    },

    vazio: {
        backgroundColor: '#1E293B',
        padding: 25,
        borderRadius: 15,
        alignItems: 'center'
    },

    iconeVazio: {
        fontSize: 30,
        marginBottom: 10
    },

    textoVazio: {
        color: '#94A3B8',
        fontSize: 13,
        textAlign: 'center'
    },

    linkVazio: {
        color: '#60A5FA',
        marginTop: 14,
        fontWeight: 'bold'
    },

    cardEvento: {
        backgroundColor: '#1E293B',
        borderRadius: 13,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334155'
    },

    linhaEvento: {
        flexDirection: 'row',
        alignItems: 'center'
    },

    indicadorEvento: {
        width: 4,
        alignSelf: 'stretch',
        backgroundColor: '#3B82F6',
        borderRadius: 5,
        marginRight: 12
    },

    conteudoEvento: {
        flex: 1
    },

    tituloEvento: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: 'bold'
    },

    descricaoEvento: {
        color: '#CBD5E1',
        fontSize: 13,
        marginTop: 6
    },

    dataCard: {
        color: '#60A5FA',
        fontSize: 12,
        marginTop: 8
    },

    botaoExcluir: {
        padding: 9,
        backgroundColor: '#7F1D1D',
        borderRadius: 8,
        marginLeft: 8
    },

    textoExcluir: {
        color: '#FCA5A5',
        fontSize: 11,
        fontWeight: 'bold'
    },

    fundoModal: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        padding: 20
    },

    modal: {
        backgroundColor: '#1E293B',
        borderRadius: 18,
        padding: 22
    },

    cabecalhoModal: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 22
    },

    tituloModal: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold'
    },

    fecharModal: {
        color: '#94A3B8',
        fontSize: 22
    },

    label: {
        color: '#CBD5E1',
        fontSize: 13,
        fontWeight: 'bold',
        marginBottom: 8,
        marginTop: 12
    },

    input: {
        backgroundColor: '#0F172A',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 10,
        padding: 13,
        color: '#FFFFFF',
        fontSize: 14
    },

    inputDescricao: {
        height: 95
    },

    botaoSalvar: {
        backgroundColor: '#2563EB',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 25
    },

    botaoDesabilitado: {
        opacity: 0.6
    },

    textoSalvar: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14
    },

    botaoCancelar: {
        alignItems: 'center',
        padding: 13,
        marginTop: 5
    },

    textoCancelar: {
        color: '#94A3B8',
        fontWeight: 'bold'
    }
});
