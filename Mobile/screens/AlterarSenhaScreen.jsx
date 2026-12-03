
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../src/services/api';

export default function AlterarSenhaScreen({ navigation }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert('Atenção', 'A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }

    try {
      setLoading(true);

      const userStr = await AsyncStorage.getItem('@StockPro:user');
      const user = userStr ? JSON.parse(userStr) : null;

      console.log('USUÁRIO SALVO:', user);
      console.log('EMAIL SALVO:', user?.email);

      if (!user?.email) {
        Alert.alert(
          'Erro',
          'E-mail não encontrado no armazenamento. Confira o console do Expo.'
        );
        return;
      }

      const response = await api.put('/alterar-senha', {
        email: user.email,
        currentPassword,
        newPassword
      });

      if (response.data.success) {
        Alert.alert('Sucesso', 'Senha alterada com sucesso!');
        setCurrentPassword('');
        setNewPassword('');
        navigation.goBack();
      } else {
        Alert.alert(
          'Erro',
          response.data.message || 'Não foi possível alterar a senha.'
        );
      }

    } catch (error) {
      console.log('ERRO AO ALTERAR SENHA:', error.response?.data || error.message);

      Alert.alert(
        'Erro',
        error.response?.data?.message || 'Erro ao conectar com o servidor.'
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alterar Senha</Text>

      <TextInput
        style={styles.input}
        placeholder="Senha Atual"
        placeholderTextColor="#94A3B8"
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
      />

      <TextInput
        style={styles.input}
        placeholder="Nova Senha"
        placeholderTextColor="#94A3B8"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleUpdatePassword}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Salvando...' : 'Salvar Nova Senha'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    padding: 20,
    justifyContent: 'center'
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center'
  },
  input: {
    backgroundColor: '#1E293B',
    color: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    fontSize: 16
  },
  button: {
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  }
});
