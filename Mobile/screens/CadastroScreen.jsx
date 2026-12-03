import React, { useState } from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert
} from 'react-native';

import api from '../src/services/api';

export default function CadastroScreen({ navigation }) {

    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');

    const handleCadastro = async () => {

        if (!nome || !email || !senha) {
            Alert.alert(
                'Atenção',
                'Preencha todos os campos.'
            );
            return;
        }

        if (senha.length < 8) {
            Alert.alert(
                'Atenção',
                'A senha deve ter no mínimo 8 caracteres.'
            );
            return;
        }

        try {

            const response = await api.post('/cadastro', {
                nome: nome,
                email: email,
                senha: senha
            });

            if (response.data.success) {

                Alert.alert(
                    'Sucesso',
                    'Cadastro realizado com sucesso!',
                    [
                        {
                            text: 'OK',
                            onPress: () => navigation.navigate('Login')
                        }
                    ]
                );

            } else {

                Alert.alert(
                    'Erro',
                    response.data.message || 'Não foi possível realizar o cadastro.'
                );
            }

        } catch (error) {

            console.log('ERRO CADASTRO:', error.response?.data || error.message);

            Alert.alert(
                'Erro',
                error.response?.data?.message ||
                'Não foi possível realizar o cadastro.'
            );
        }
    };

    return (
        <View style={styles.container}>

            <Text style={styles.title}>
                Criar conta
            </Text>

            <Text style={styles.subtitle}>
                Cadastre-se no L-TECH
            </Text>

            <TextInput
                placeholder="Nome"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
                value={nome}
                onChangeText={setNome}
            />

            <TextInput
                placeholder="E-mail"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <TextInput
                placeholder="Senha"
                placeholderTextColor="#9CA3AF"
                style={styles.input}
                value={senha}
                onChangeText={setSenha}
                secureTextEntry
            />

            <TouchableOpacity
                style={styles.button}
                onPress={handleCadastro}
            >
                <Text style={styles.buttonText}>
                    Cadastrar
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.navigate('Login')}
            >
                <Text style={styles.backText}>
                    Voltar para o login
                </Text>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: '#0F172A',
        justifyContent: 'center',
        padding: 25
    },

    title: {
        color: '#FFFFFF',
        fontSize: 30,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8
    },

    subtitle: {
        color: '#94A3B8',
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 35
    },

    input: {
        backgroundColor: '#1E293B',
        height: 55,
        borderRadius: 12,
        paddingHorizontal: 15,
        color: '#FFFFFF',
        marginBottom: 15
    },

    button: {
        backgroundColor: '#2563EB',
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10
    },

    buttonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold'
    },

    backButton: {
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10
    },

    backText: {
        color: '#60A5FA',
        fontSize: 16,
        fontWeight: '600'
    }

});