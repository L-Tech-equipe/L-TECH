
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../src/services/api';

export default function LoginScreen({ navigation }) {

  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {

    if (!user.trim() || !password) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    if (loading) return;

    setLoading(true);

    try {

      console.log('INICIANDO LOGIN...');
      console.log('ENDPOINT:', api.defaults.baseURL);

      const response = await api.post('/login', {
        email: user.trim(),
        password: password
      });

      console.log('RESPOSTA LOGIN:', response.data);

      if (response.data.success === true) {

        const cliente = response.data.cliente;

        if (!cliente || !cliente.email) {
          Alert.alert(
            'Erro',
            'A API não retornou os dados do cliente corretamente.'
          );
          return;
        }

        await AsyncStorage.setItem(
          '@StockPro:user',
          JSON.stringify({
            idcliente: cliente.idcliente,
            nome: cliente.nome,
            email: cliente.email
          })
        );

        console.log('LOGIN REALIZADO:', cliente.email);

        navigation.reset({
          index: 0,
          routes: [
            {
              name: 'App',
              params: {
                cliente: cliente
              }
            }
          ]
        });

      } else {

        Alert.alert(
          'Login não realizado',
          response.data.message || 'E-mail ou senha incorretos.'
        );

      }

    } catch (error) {

      console.log('ERRO COMPLETO:', error);
      console.log('ERRO API:', error.response?.data);
      console.log('STATUS HTTP:', error.response?.status);
      console.log('MENSAGEM:', error.message);

      let mensagem = 'Não foi possível realizar o login.';

      if (error.response) {
        mensagem =
          error.response.data?.message ||
          `Erro no servidor: ${error.response.status}`;
      } else if (error.request) {
        mensagem = 'Não foi possível conectar ao servidor. Verifique se o backend está ligado e se o IP está correto.';
      } else {
        mensagem = error.message;
      }

      Alert.alert('Erro no login', mensagem);

    } finally {
      setLoading(false);
    }
  };

  return (

    <View style={styles.container}>

      <Image
        source={require('../assets/logo.png')}
        style={styles.logo}
      />

      <Text style={styles.subtitle}>
        Controle de estoque inteligente
      </Text>

      <TextInput
        placeholder="E-mail"
        placeholderTextColor="#9CA3AF"
        style={styles.input}
        value={user}
        onChangeText={setUser}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
      />

      <TextInput
        placeholder="Senha"
        placeholderTextColor="#9CA3AF"
        secureTextEntry
        style={styles.input}
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}
      >

        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Entrar
          </Text>
        )}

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

  logo: {
    width: 200,
    height: 100,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 10
  },

  subtitle: {
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 40,
    fontSize: 16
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

  buttonDisabled: {
    opacity: 0.7
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold'
  }

});
