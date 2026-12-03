import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../src/services/api';
import { ThemeContext } from '../App'; // Importa o contexto global de tema

export default function SettingsScreen({ navigation }) {
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);
  const [notifications, setNotifications] = useState(true);
  const [userData, setUserData] = useState({
    name: 'Carregando...',
    role: 'Operador de Estoque',
    email: 'carregando...',
  });

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@StockPro:user');
      if (storedUser) {
        setUserData(JSON.parse(storedUser));
      } else {
        const response = await api.get('/perfil');
        if (response.data.success) {
          setUserData(response.data.user);
        }
      }
    } catch (error) {
      console.log('Erro ao carregar dados do usuário:', error);
      setUserData({
        name: 'Usuário Local',
        role: 'Operador de Estoque',
        email: 'usuario@estoque.com',
      });
    }
  };

  const handleLogout = async () => {
    Alert.alert('Sair da Conta', 'Deseja realmente sair da aplicação?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem('@StockPro:token');
          await AsyncStorage.removeItem('@StockPro:user');
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        },
      },
    ]);
  };

  // Estilos dinâmicos baseados no Modo Escuro global
  const themeStyles = {
    container: { backgroundColor: darkMode ? '#020617' : '#F8FAFC' },
    card: { backgroundColor: darkMode ? '#1E293B' : '#FFFFFF' },
    textMain: { color: darkMode ? '#FFFFFF' : '#0F172A' },
  };

  return (
    <ScrollView style={[styles.container, themeStyles.container]} showsVerticalScrollIndicator={false}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={[styles.title, themeStyles.textMain]}>Configurações</Text>
        <Text style={styles.subtitle}>Gerencie preferências do sistema</Text>
      </View>

      {/* PERFIL */}
      <View style={[styles.profileCard, themeStyles.card]}>
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=1200&auto=format&fit=crop',
          }}
          style={styles.avatar}
        />
        <View style={styles.profileInfo}>
          <Text style={[styles.userName, themeStyles.textMain]}>{userData.name}</Text>
          <Text style={styles.userRole}>{userData.role}</Text>
          <Text style={styles.userEmail}>{userData.email}</Text>
        </View>
      </View>

      {/* PREFERÊNCIAS */}
      <Text style={[styles.sectionTitle, themeStyles.textMain]}>Preferências</Text>

      <View style={[styles.optionCard, themeStyles.card]}>
        <View style={styles.optionLeft}>
          <View style={styles.iconBlue}>
            <Ionicons name="moon-outline" size={22} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.optionTitle, themeStyles.textMain]}>Modo Escuro</Text>
            <Text style={styles.optionSubtitle}>Tema visual do aplicativo</Text>
          </View>
        </View>
        <Switch value={darkMode} onValueChange={toggleDarkMode} />
      </View>

      <View style={[styles.optionCard, themeStyles.card]}>
        <View style={styles.optionLeft}>
          <View style={styles.iconGreen}>
            <Ionicons name="notifications-outline" size={22} color="#22C55E" />
          </View>
          <View>
            <Text style={[styles.optionTitle, themeStyles.textMain]}>Notificações</Text>
            <Text style={styles.optionSubtitle}>Alertas do sistema</Text>
          </View>
        </View>
        <Switch value={notifications} onValueChange={setNotifications} />
      </View>

      {/* SEGURANÇA */}
      <Text style={[styles.sectionTitle, themeStyles.textMain]}>Conta e Segurança</Text>

      <TouchableOpacity 
        style={[styles.menuCard, themeStyles.card]} 
        onPress={() => navigation.navigate('AlterarSenha')}
      >
        <View style={styles.menuLeft}>
          <View style={styles.iconPurple}>
            <Ionicons name="lock-closed-outline" size={22} color="#A855F7" />
          </View>
          <View>
            <Text style={[styles.menuTitle, themeStyles.textMain]}>Alterar Senha</Text>
            <Text style={styles.menuSubtitle}>Atualizar credenciais</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#94A3B8" />
      </TouchableOpacity>

      {/* LOGOUT */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={24} color="#fff" />
        <Text style={styles.logoutText}>Sair da Conta</Text>
      </TouchableOpacity>

      <View style={{ height: 50 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  header: { marginTop: 55, marginBottom: 30 },
  title: { fontSize: 32, fontWeight: 'bold' },
  subtitle: { color: '#94A3B8', marginTop: 5, fontSize: 15 },
  profileCard: { borderRadius: 28, padding: 22, flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 80, height: 80, borderRadius: 22 },
  profileInfo: { flex: 1, marginLeft: 18 },
  userName: { fontSize: 22, fontWeight: 'bold' },
  userRole: { color: '#3B82F6', marginTop: 5, fontWeight: '600' },
  userEmail: { color: '#94A3B8', marginTop: 6, fontSize: 14 },
  sectionTitle: { fontSize: 22, fontWeight: 'bold', marginTop: 35, marginBottom: 18 },
  optionCard: { borderRadius: 22, padding: 18, marginBottom: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionLeft: { flexDirection: 'row', alignItems: 'center' },
  optionTitle: { fontSize: 17, fontWeight: 'bold' },
  optionSubtitle: { color: '#94A3B8', marginTop: 4, fontSize: 13 },
  menuCard: { borderRadius: 22, padding: 18, marginBottom: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  menuLeft: { flexDirection: 'row', alignItems: 'center' },
  menuTitle: { fontSize: 17, fontWeight: 'bold' },
  menuSubtitle: { color: '#94A3B8', marginTop: 4, fontSize: 13 },
  iconBlue: { width: 50, height: 50, backgroundColor: '#172554', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  iconGreen: { width: 50, height: 50, backgroundColor: '#052E16', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  iconPurple: { width: 50, height: 50, backgroundColor: '#3B0764', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  logoutButton: { backgroundColor: '#DC2626', height: 65, borderRadius: 22, marginTop: 35, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  logoutText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});