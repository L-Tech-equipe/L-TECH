
import React, { useState, useCallback } from 'react';

import {
    View,
    Text,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
    Alert,
    TouchableOpacity,
    TextInput,
    Modal,
    ScrollView,
    KeyboardAvoidingView,
    Platform
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import api from '../src/services/api';

export default function ClientesScreen() {
    const [clientes, setClientes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [atualizando, setAtualizando] = useState(false);
    const [modalVisivel, setModalVisivel] = useState(false);
    const [salvando, setSalvando] = useState(false);

    const [nome, setNome] = useState('');
    const [cpf, setCpf] = useState('');
    const [email, setEmail] = useState('');
    const [telefone, setTelefone] = useState('');
    const [senha, setSenha] = useState('');

    const carregarClientes = async () => {
        try {
            const resposta = await api.get('/clientes');

            if (resposta.data.sucesso) {
                setClientes(resposta.data.clientes || []);
            }
        } catch (erro) {
            console.log(
                'Erro ao carregar clientes:',
                erro.response?.data || erro.message
            );

            Alert.alert(
                'Erro',
                'Não foi possível carregar os clientes.'
            );
        } finally {
            setCarregando(false);
            setAtualizando(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            carregarClientes();
        }, [])
    );

    const atualizar = () => {
        setAtualizando(true);
        carregarClientes();
    };

    const limparFormulario = () => {
        setNome('');
        setCpf('');
        setEmail('');
        setTelefone('');
        setSenha('');
    };

    const cadastrarCliente = async () => {
        if (!nome.trim() || !email.trim() || !senha) {
            Alert.alert(
                'Atenção',
                'Preencha nome, e-mail e senha.'
            );
            return;
        }

        if (senha.length < 8) {
            Alert.alert(
                'Atenção',
                'A senha deve ter pelo menos 8 caracteres.'
            );
            return;
        }

        try {
            setSalvando(true);

            const resposta = await api.post('/clientes', {
                nome: nome.trim(),
                cpf: cpf.trim(),
                email: email.trim(),
                telefone: telefone.trim(),
                senha
            });

            if (resposta.data.sucesso) {
                limparFormulario();
                setModalVisivel(false);

                await carregarClientes();

                Alert.alert(
                    'Sucesso',
                    'Cliente cadastrado com sucesso!'
                );
            } else {
                Alert.alert(
                    'Erro',
                    resposta.data.mensagem ||
                    'Não foi possível cadastrar.'
                );
            }
        } catch (erro) {
            console.log(
                'Erro ao cadastrar:',
                erro.response?.data || erro.message
            );

            Alert.alert(
                'Erro',
                erro.response?.data?.mensagem ||
                'Não foi possível cadastrar o cliente.'
            );
        } finally {
            setSalvando(false);
        }
    };

    const renderizarCliente = ({ item }) => (
        <View style={styles.card}>
            <Text style={styles.nome}>
                {item.nome}
            </Text>

            <Text style={styles.info}>
                E-mail: {item.email || 'Não informado'}
            </Text>

            <Text style={styles.info}>
                CPF: {item.cpf || 'Não informado'}
            </Text>

            <Text style={styles.info}>
                Telefone: {item.telefone || 'Não informado'}
            </Text>
        </View>
    );

    if (carregando) {
        return (
            <View style={styles.centralizado}>
                <ActivityIndicator
                    size="large"
                    color="#3B82F6"
                />

                <Text style={styles.carregando}>
                    Carregando clientes...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>

            <View style={styles.cabecalho}>
                <View>
                    <Text style={styles.titulo}>
                        Clientes
                    </Text>

                    <Text style={styles.subtitulo}>
                        {clientes.length} cliente(s) cadastrado(s)
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.botaoAdicionar}
                    onPress={() => setModalVisivel(true)}
                >
                    <Text style={styles.textoBotaoAdicionar}>
                        + Novo
                    </Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={clientes}
                keyExtractor={(item, index) =>
                    String(item.idcliente || index)
                }
                renderItem={renderizarCliente}
                refreshControl={
                    <RefreshControl
                        refreshing={atualizando}
                        onRefresh={atualizar}
                        tintColor="#3B82F6"
                    />
                }
                ListEmptyComponent={
                    <Text style={styles.vazio}>
                        Nenhum cliente cadastrado.
                    </Text>
                }
                contentContainerStyle={styles.lista}
            />

            <Modal
                visible={modalVisivel}
                animationType="slide"
                transparent
                onRequestClose={() => setModalVisivel(false)}
            >
                <KeyboardAvoidingView
                    style={styles.fundoModal}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : 'height'
                    }
                >
                    <View style={styles.modal}>
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            <Text style={styles.tituloModal}>
                                Novo cliente
                            </Text>

                            <Text style={styles.label}>
                                Nome *
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Digite o nome"
                                placeholderTextColor="#64748B"
                                value={nome}
                                onChangeText={setNome}
                            />

                            <Text style={styles.label}>
                                CPF
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Digite o CPF"
                                placeholderTextColor="#64748B"
                                keyboardType="numeric"
                                value={cpf}
                                onChangeText={setCpf}
                            />

                            <Text style={styles.label}>
                                E-mail *
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Digite o e-mail"
                                placeholderTextColor="#64748B"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={email}
                                onChangeText={setEmail}
                            />

                            <Text style={styles.label}>
                                Telefone
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Digite o telefone"
                                placeholderTextColor="#64748B"
                                keyboardType="phone-pad"
                                value={telefone}
                                onChangeText={setTelefone}
                            />

                            <Text style={styles.label}>
                                Senha *
                            </Text>

                            <TextInput
                                style={styles.input}
                                placeholder="Mínimo de 8 caracteres"
                                placeholderTextColor="#64748B"
                                secureTextEntry
                                value={senha}
                                onChangeText={setSenha}
                            />

                            <TouchableOpacity
                                style={[
                                    styles.botaoSalvar,
                                    salvando && styles.botaoDesabilitado
                                ]}
                                onPress={cadastrarCliente}
                                disabled={salvando}
                            >
                                {salvando ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.textoBotao}>
                                        Cadastrar cliente
                                    </Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.botaoCancelar}
                                onPress={() => {
                                    limparFormulario();
                                    setModalVisivel(false);
                                }}
                                disabled={salvando}
                            >
                                <Text style={styles.textoCancelar}>
                                    Cancelar
                                </Text>
                            </TouchableOpacity>

                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
        padding: 20
    },

    centralizado: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#0F172A'
    },

    carregando: {
        marginTop: 12,
        color: '#CBD5E1'
    },

    cabecalho: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 18
    },

    titulo: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#F8FAFC'
    },

    subtitulo: {
        fontSize: 14,
        color: '#94A3B8',
        marginTop: 5
    },

    botaoAdicionar: {
        backgroundColor: '#2563EB',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 10
    },

    textoBotaoAdicionar: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14
    },

    lista: {
        paddingBottom: 20,
        flexGrow: 1
    },

    card: {
        backgroundColor: '#1E293B',
        padding: 18,
        borderRadius: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#334155',
        elevation: 3
    },

    nome: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#F8FAFC',
        marginBottom: 10
    },

    info: {
        fontSize: 14,
        color: '#CBD5E1',
        marginBottom: 5
    },

    vazio: {
        textAlign: 'center',
        color: '#94A3B8',
        marginTop: 40,
        fontSize: 15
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
        padding: 22,
        maxHeight: '90%'
    },

    tituloModal: {
        fontSize: 23,
        fontWeight: 'bold',
        color: '#F8FAFC',
        marginBottom: 20
    },

    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#E2E8F0',
        marginBottom: 7,
        marginTop: 10
    },

    input: {
        backgroundColor: '#0F172A',
        borderWidth: 1,
        borderColor: '#475569',
        borderRadius: 10,
        padding: 13,
        fontSize: 15,
        color: '#F8FAFC'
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

    textoBotao: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 15
    },

    botaoCancelar: {
        padding: 14,
        alignItems: 'center',
        marginTop: 5
    },

    textoCancelar: {
        color: '#CBD5E1',
        fontWeight: '600'
    }
});
