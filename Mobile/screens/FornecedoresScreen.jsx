
import React, { useState, useEffect } from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Alert,
    ActivityIndicator,
    RefreshControl
} from 'react-native';

import api from '../src/services/api';

export default function FornecedoresScreen() {

    const [fornecedores, setFornecedores] = useState([]);

    const [nome, setNome] = useState('');
    const [cnpj, setCnpj] = useState('');
    const [telefone, setTelefone] = useState('');
    const [email, setEmail] = useState('');
    const [endereco, setEndereco] = useState('');
    const [produtoFornecido, setProdutoFornecido] = useState('');

    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [atualizando, setAtualizando] = useState(false);
    const [mostrarFormulario, setMostrarFormulario] = useState(false);

    useEffect(() => {
        carregarFornecedores();
    }, []);

    async function carregarFornecedores() {
        try {
            const resposta = await api.get('/fornecedores');

            if (resposta.data.sucesso) {
                setFornecedores(resposta.data.fornecedores || []);
            } else {
                Alert.alert('Aviso', 'Não foi possível carregar os fornecedores.');
            }

        } catch (erro) {
            console.log('Erro ao carregar fornecedores:', erro.response?.data || erro.message);

            Alert.alert(
                'Erro',
                'Não foi possível conectar ao servidor.'
            );
        } finally {
            setCarregando(false);
            setAtualizando(false);
        }
    }

    async function cadastrarFornecedor() {

        if (!nome.trim()) {
            Alert.alert('Atenção', 'Informe o nome do fornecedor.');
            return;
        }

        try {
            setSalvando(true);

            const resposta = await api.post('/fornecedores', {
                nome: nome.trim(),
                cnpj: cnpj.trim(),
                telefone: telefone.trim(),
                email: email.trim(),
                endereco: endereco.trim(),
                produto_fornecido: produtoFornecido.trim()
            });

            if (resposta.data.sucesso) {

                Alert.alert(
                    'Sucesso',
                    resposta.data.mensagem || 'Fornecedor cadastrado!'
                );

                limparFormulario();
                setMostrarFormulario(false);

                await carregarFornecedores();

            } else {
                Alert.alert('Erro', resposta.data.mensagem || 'Não foi possível cadastrar.');
            }

        } catch (erro) {
            console.log('Erro ao cadastrar:', erro.response?.data || erro.message);

            Alert.alert(
                'Erro',
                erro.response?.data?.mensagem || 'Não foi possível cadastrar o fornecedor.'
            );
        } finally {
            setSalvando(false);
        }
    }

    function limparFormulario() {
        setNome('');
        setCnpj('');
        setTelefone('');
        setEmail('');
        setEndereco('');
        setProdutoFornecido('');
    }

    function atualizarLista() {
        setAtualizando(true);
        carregarFornecedores();
    }

    function Campo({ titulo, valor, alterar, placeholder, teclado = 'default' }) {
        return (
            <View style={styles.campoContainer}>
                <Text style={styles.label}>{titulo}</Text>

                <TextInput
                    style={styles.input}
                    value={valor}
                    onChangeText={alterar}
                    placeholder={placeholder}
                    placeholderTextColor="#64748B"
                    keyboardType={teclado}
                    autoCapitalize={teclado === 'email-address' ? 'none' : 'sentences'}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>

            <View style={styles.header}>
                <View>
                    <Text style={styles.titulo}>Fornecedores</Text>
                    <Text style={styles.subtitulo}>
                        Gerencie seus fornecedores
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.botaoAdicionar}
                    onPress={() => setMostrarFormulario(!mostrarFormulario)}
                >
                    <Text style={styles.textoBotaoAdicionar}>
                        {mostrarFormulario ? 'Fechar' : '+ Novo'}
                    </Text>
                </TouchableOpacity>
            </View>

            {mostrarFormulario && (
                <ScrollView
                    style={styles.formulario}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={styles.tituloFormulario}>
                        Cadastrar fornecedor
                    </Text>

                    <Campo
                        titulo="Nome do fornecedor *"
                        valor={nome}
                        alterar={setNome}
                        placeholder="Digite o nome"
                    />

                    <Campo
                        titulo="CNPJ"
                        valor={cnpj}
                        alterar={setCnpj}
                        placeholder="Digite o CNPJ"
                        teclado="numeric"
                    />

                    <Campo
                        titulo="Telefone"
                        valor={telefone}
                        alterar={setTelefone}
                        placeholder="Digite o telefone"
                        teclado="phone-pad"
                    />

                    <Campo
                        titulo="E-mail"
                        valor={email}
                        alterar={setEmail}
                        placeholder="Digite o e-mail"
                        teclado="email-address"
                    />

                    <Campo
                        titulo="Endereço"
                        valor={endereco}
                        alterar={setEndereco}
                        placeholder="Digite o endereço"
                    />

                    <Campo
                        titulo="Produto fornecido"
                        valor={produtoFornecido}
                        alterar={setProdutoFornecido}
                        placeholder="Digite o produto"
                    />

                    <TouchableOpacity
                        style={styles.botaoSalvar}
                        onPress={cadastrarFornecedor}
                        disabled={salvando}
                    >
                        {salvando ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.textoBotaoSalvar}>
                                Cadastrar fornecedor
                            </Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.botaoCancelar}
                        onPress={() => {
                            limparFormulario();
                            setMostrarFormulario(false);
                        }}
                    >
                        <Text style={styles.textoBotaoCancelar}>
                            Cancelar
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            )}

            <View style={styles.areaLista}>
                <View style={styles.listaHeader}>
                    <Text style={styles.tituloLista}>
                        Fornecedores cadastrados
                    </Text>

                    <Text style={styles.contador}>
                        {fornecedores.length}
                    </Text>
                </View>

                {carregando ? (
                    <ActivityIndicator
                        size="large"
                        color="#3B82F6"
                        style={{ marginTop: 40 }}
                    />
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        refreshControl={
                            <RefreshControl
                                refreshing={atualizando}
                                onRefresh={atualizarLista}
                                tintColor="#3B82F6"
                            />
                        }
                    >
                        {fornecedores.length === 0 ? (
                            <View style={styles.vazio}>
                                <Text style={styles.vazioTitulo}>
                                    Nenhum fornecedor encontrado
                                </Text>

                                <Text style={styles.vazioTexto}>
                                    Cadastre um fornecedor para começar.
                                </Text>
                            </View>
                        ) : (
                            fornecedores.map((item) => (
                                <View
                                    key={String(item.idfornecedor)}
                                    style={styles.card}
                                >
                                    <View style={styles.cardTopo}>
                                        <View style={styles.iconeFornecedor}>
                                            <Text style={styles.iconeTexto}>
                                                {item.nome?.charAt(0)?.toUpperCase() || 'F'}
                                            </Text>
                                        </View>

                                        <View style={styles.cardTituloArea}>
                                            <Text style={styles.nomeFornecedor}>
                                                {item.nome}
                                            </Text>

                                            <Text style={styles.idFornecedor}>
                                                Fornecedor #{item.idfornecedor}
                                            </Text>
                                        </View>
                                    </View>

                                    {item.cnpj ? (
                                        <Text style={styles.info}>
                                            CNPJ: {item.cnpj}
                                        </Text>
                                    ) : null}

                                    {item.telefone ? (
                                        <Text style={styles.info}>
                                            Telefone: {item.telefone}
                                        </Text>
                                    ) : null}

                                    {item.email ? (
                                        <Text style={styles.info}>
                                            E-mail: {item.email}
                                        </Text>
                                    ) : null}

                                    {item.endereco ? (
                                        <Text style={styles.info}>
                                            Endereço: {item.endereco}
                                        </Text>
                                    ) : null}

                                    {item.produto_fornecido ? (
                                        <Text style={styles.info}>
                                            Produto: {item.produto_fornecido}
                                        </Text>
                                    ) : null}
                                </View>
                            ))
                        )}
                    </ScrollView>
                )}
            </View>

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: '#0B1220',
        paddingTop: 50,
        paddingHorizontal: 20
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25
    },

    titulo: {
        fontSize: 25,
        fontWeight: 'bold',
        color: '#FFFFFF'
    },

    subtitulo: {
        color: '#94A3B8',
        fontSize: 13,
        marginTop: 5
    },

    botaoAdicionar: {
        backgroundColor: '#2563EB',
        paddingVertical: 11,
        paddingHorizontal: 16,
        borderRadius: 10
    },

    textoBotaoAdicionar: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 13
    },

    formulario: {
        backgroundColor: '#111C30',
        padding: 16,
        borderRadius: 15,
        marginBottom: 20,
        maxHeight: '55%'
    },

    tituloFormulario: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15
    },

    campoContainer: {
        marginBottom: 13
    },

    label: {
        color: '#CBD5E1',
        fontSize: 13,
        marginBottom: 7
    },

    input: {
        backgroundColor: '#1E293B',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 9,
        paddingHorizontal: 13,
        paddingVertical: 12,
        color: '#FFFFFF',
        fontSize: 14
    },

    botaoSalvar: {
        backgroundColor: '#2563EB',
        padding: 14,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 5
    },

    textoBotaoSalvar: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 14
    },

    botaoCancelar: {
        padding: 12,
        alignItems: 'center',
        marginTop: 5
    },

    textoBotaoCancelar: {
        color: '#94A3B8',
        fontWeight: 'bold'
    },

    areaLista: {
        flex: 1
    },

    listaHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 15
    },

    tituloLista: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: 'bold'
    },

    contador: {
        backgroundColor: '#1D4ED8',
        color: '#FFFFFF',
        paddingHorizontal: 11,
        paddingVertical: 5,
        borderRadius: 20,
        overflow: 'hidden',
        fontWeight: 'bold'
    },

    card: {
        backgroundColor: '#111C30',
        borderWidth: 1,
        borderColor: '#26364F',
        borderRadius: 14,
        padding: 16,
        marginBottom: 13
    },

    cardTopo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12
    },

    iconeFornecedor: {
        width: 43,
        height: 43,
        borderRadius: 12,
        backgroundColor: '#1D4ED8',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
    },

    iconeTexto: {
        color: '#FFFFFF',
        fontSize: 19,
        fontWeight: 'bold'
    },

    cardTituloArea: {
        flex: 1
    },

    nomeFornecedor: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold'
    },

    idFornecedor: {
        color: '#64748B',
        fontSize: 11,
        marginTop: 4
    },

    info: {
        color: '#CBD5E1',
        fontSize: 13,
        marginTop: 7
    },

    vazio: {
        alignItems: 'center',
        paddingVertical: 45
    },

    vazioTitulo: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center'
    },

    vazioTexto: {
        color: '#94A3B8',
        fontSize: 13,
        marginTop: 8,
        textAlign: 'center'
    }

});
