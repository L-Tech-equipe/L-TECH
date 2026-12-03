import React, { useState, useCallback } from 'react';

import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    Modal
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';

import QRCode from 'react-native-qrcode-svg';

import api from '../src/services/api';

export default function ProductsScreen() {

    const [search, setSearch] = useState('');
    const [products, setProducts] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);

    useFocusEffect(
        useCallback(() => {

            api.get('/products')
                .then(res => setProducts(res.data))
                .catch(err => console.log(err));

        }, [])
    );

    const filtered = products.filter(item =>
        item.nome?.toLowerCase().includes(search.toLowerCase())
    );

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Produtos
            </Text>

            <Text style={styles.subtitle}>
                Produtos cadastrados
            </Text>

            <TextInput
                style={styles.search}
                placeholder="Pesquisar produtos..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
            />

            <FlatList
                data={filtered}
                keyExtractor={item =>
                    item.idproduto.toString()
                }
                renderItem={({ item }) => (

                    <View style={styles.card}>

                        <Text style={styles.name}>
                            {item.nome}
                        </Text>

                        <Text style={styles.info}>
                            Estoque: {item.estoqueatual}
                        </Text>

                        <Text style={styles.price}>
                            R$ {Number(item.preco).toFixed(2)}
                        </Text>

                        <TouchableOpacity
                            style={styles.qrButton}
                            onPress={() =>
                                setSelectedProduct(item)
                            }
                        >
                            <Text style={styles.qrButtonText}>
                                Ver QR Code
                            </Text>
                        </TouchableOpacity>

                    </View>
                )}
            />

            <Modal
                visible={selectedProduct !== null}
                transparent={true}
                animationType="fade"
                onRequestClose={() =>
                    setSelectedProduct(null)
                }
            >

                <View style={styles.modalBackground}>

                    <View style={styles.modal}>

                        <Text style={styles.modalTitle}>
                            {selectedProduct?.nome}
                        </Text>

                        {selectedProduct && (
                            <QRCode
                                value={String(
                                    selectedProduct.idproduto
                                )}
                                size={180}
                                color="#000"
                                backgroundColor="#fff"
                            />
                        )}

                        <Text style={styles.code}>
                            Código: {selectedProduct?.idproduto}
                        </Text>

                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() =>
                                setSelectedProduct(null)
                            }
                        >
                            <Text style={styles.closeText}>
                                Fechar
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
        backgroundColor: '#020617',
        padding: 20
    },

    title: {
        color: '#fff',
        fontSize: 32,
        fontWeight: 'bold',
        marginTop: 40
    },

    subtitle: {
        color: '#94A3B8',
        marginBottom: 20
    },

    search: {
        backgroundColor: '#1E293B',
        color: '#fff',
        padding: 18,
        borderRadius: 15,
        marginBottom: 20
    },

    card: {
        backgroundColor: '#1E293B',
        padding: 20,
        borderRadius: 20,
        marginBottom: 15
    },

    name: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold'
    },

    info: {
        color: '#CBD5E1',
        marginTop: 8
    },

    price: {
        color: '#3B82F6',
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 10
    },

    qrButton: {
        backgroundColor: '#2563EB',
        padding: 14,
        borderRadius: 12,
        marginTop: 15
    },

    qrButtonText: {
        color: '#fff',
        textAlign: 'center',
        fontWeight: 'bold'
    },

    modalBackground: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center'
    },

    modal: {
        backgroundColor: '#fff',
        padding: 25,
        borderRadius: 20,
        alignItems: 'center'
    },

    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#020617'
    },

    code: {
        marginTop: 15,
        color: '#475569',
        fontSize: 16
    },

    closeButton: {
        backgroundColor: '#DC2626',
        padding: 15,
        borderRadius: 12,
        marginTop: 20,
        width: 180
    },

    closeText: {
        color: '#fff',
        textAlign: 'center',
        fontWeight: 'bold'
    }

});