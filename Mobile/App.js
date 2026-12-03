
import React, { createContext, useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import ProductsScreen from './screens/ProductsScreen';
import FornecedoresScreen from './screens/FornecedoresScreen';
import ClientesScreen from './screens/ClientesScreen';
import EntryScreen from './screens/EntryScreen';
import ExitScreen from './screens/ExitScreen';
import HistoryScreen from './screens/HistoryScreen';
import SettingsScreen from './screens/SettingsScreen';
import AgendaScreen from './screens/AgendaScreen';
import AlterarSenhaScreen from './screens/AlterarSenhaScreen';

export const ThemeContext = createContext();

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabNavigator({ route }) {
    const cliente = route.params?.cliente;

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarShowLabel: false,

                tabBarStyle: {
                    backgroundColor: '#0F172A',
                    borderTopWidth: 0,
                    height: 65,
                    paddingBottom: 8,
                    paddingTop: 8
                },

                tabBarIcon: ({ focused }) => {
                    let iconName;

                    if (route.name === 'Home') {
                        iconName = focused ? 'home' : 'home-outline';
                    } else if (route.name === 'Produtos') {
                        iconName = focused ? 'cube' : 'cube-outline';
                    } else if (route.name === 'Fornecedores') {
                        iconName = focused ? 'people' : 'people-outline';
                    } else if (route.name === 'Clientes') {
                        iconName = focused ? 'person' : 'person-outline';
                    } else if (route.name === 'Agenda') {
                        iconName = focused ? 'calendar' : 'calendar-outline';
                    } else if (route.name === 'Entrada') {
                        iconName = focused
                            ? 'arrow-down-circle'
                            : 'arrow-down-circle-outline';
                    } else if (route.name === 'Saída') {
                        iconName = focused
                            ? 'arrow-up-circle'
                            : 'arrow-up-circle-outline';
                    } else if (route.name === 'Histórico') {
                        iconName = focused ? 'time' : 'time-outline';
                    } else if (route.name === 'Ajustes') {
                        iconName = focused ? 'settings' : 'settings-outline';
                    }

                    return (
                        <Ionicons
                            name={iconName}
                            size={24}
                            color={focused ? '#3B82F6' : '#94A3B8'}
                        />
                    );
                }
            })}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                initialParams={{ cliente }}
            />

            <Tab.Screen
                name="Produtos"
                component={ProductsScreen}
            />

            <Tab.Screen
                name="Fornecedores"
                component={FornecedoresScreen}
            />

            <Tab.Screen
                name="Clientes"
                component={ClientesScreen}
            />

            <Tab.Screen
                name="Agenda"
                component={AgendaScreen}
            />

            <Tab.Screen
                name="Entrada"
                component={EntryScreen}
            />

            <Tab.Screen
                name="Saída"
                component={ExitScreen}
            />

            <Tab.Screen
                name="Histórico"
                component={HistoryScreen}
            />

            <Tab.Screen
                name="Ajustes"
                component={SettingsScreen}
                initialParams={{ cliente }}
            />
        </Tab.Navigator>
    );
}

export default function App() {
    const [darkMode, setDarkMode] = useState(true);

    useEffect(() => {
        loadThemePreference();
    }, []);

    const loadThemePreference = async () => {
        try {
            const savedDarkMode = await AsyncStorage.getItem(
                '@StockPro:darkMode'
            );

            if (savedDarkMode !== null) {
                setDarkMode(JSON.parse(savedDarkMode));
            }
        } catch (error) {
            console.log('Erro ao carregar tema:', error);
        }
    };

    const toggleDarkMode = async (value) => {
        setDarkMode(value);

        try {
            await AsyncStorage.setItem(
                '@StockPro:darkMode',
                JSON.stringify(value)
            );
        } catch (error) {
            console.log('Erro ao salvar tema:', error);
        }
    };

    return (
        <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
            <NavigationContainer>
                <Stack.Navigator
                    initialRouteName="Login"
                    screenOptions={{ headerShown: false }}
                >
                    <Stack.Screen
                        name="Login"
                        component={LoginScreen}
                    />

                    <Stack.Screen
                        name="App"
                        component={TabNavigator}
                    />

                    <Stack.Screen
                        name="AlterarSenha"
                        component={AlterarSenhaScreen}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        </ThemeContext.Provider>
    );
}
