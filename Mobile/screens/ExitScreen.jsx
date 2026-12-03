import React, { useState, useEffect } from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    FlatList,
    StyleSheet
} from 'react-native';

import api from '../src/services/api';
import QRCodeScannerModal from '../components/QRCodeScannerModal';

export default function ExitScreen() {

    const [product, setProduct] = useState(null);
    const [products, setProducts] = useState([]);
    const [quantity, setQuantity] = useState('');
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [showProducts, setShowProducts] = useState(false);

    useEffect(() => {
        carregarProdutos();
    }, []);

    const carregarProdutos = async () => {
        try {
            const response = await api.get('/products');

            console.log('PRODUTOS:', response.data);

            setProducts(response.data);

        } catch (error) {
            console.log(
                'ERRO AO CARREGAR PRODUTOS:',
                error.response?.data || error.message
            );

            Alert.alert(
                'Erro',
                'Não foi possível carregar os produtos.'
            );
        }
    };

    const handleReadQRCode = async (data) => {

        setIsScannerOpen(false);

        try {

            const response = await api.get(`/products/${data}`);

            setProduct(response.data);
            setQuantity('');

        } catch (error) {

            Alert.alert(
                'Erro',
                'Produto não encontrado no banco.'
            );
        }
    };

    const escolherProduto = (item) => {

        setProduct(item);
        setShowProducts(false);
        setQuantity('');
    };

    const sair = async () => {

        const qtd = Number(quantity);

        if (!product) {
            Alert.alert(
                'Erro',
                'Escolha um produto primeiro.'
            );
            return;
        }

        if (!qtd || qtd <= 0) {
            Alert.alert(
                'Erro',
                'Digite uma quantidade válida.'
            );
            return;
        }

        if (qtd > Number(product.estoqueatual)) {
            Alert.alert(
                'Erro',
                'Estoque insuficiente.'
            );
            return;
        }

        try {

            await api.post('/stock/move', {
                productId: product.idproduto,
                type: 'SAIDA',
                quantity: qtd
            });

            Alert.alert(
                'Sucesso',
                'Saída realizada!'
            );

            setQuantity('');

            const response = await api.get(
                `/products/${product.idproduto}`
            );

            setProduct(response.data);

            await carregarProdutos();

        } catch (error) {

            console.log(
                'ERRO SAÍDA:',
                error.response?.data || error.message
            );

            Alert.alert(
                'Erro',
                error.response?.data?.message ||
                'Não foi possível realizar a saída.'
            );
        }
    };

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Saída de Estoque
            </Text>

            <TouchableOpacity
                onPress={() => setShowProducts(!showProducts)}
                style={styles.selectButton}
            >

                <Text style={styles.buttonText}>
                    {showProducts
                        ? 'Fechar Produtos'
                        : 'Escolher Produto'}
                </Text>

            </TouchableOpacity>

            {showProducts && (

                <View style={styles.productList}>

                    {products.length === 0 ? (

                        <Text style={styles.emptyText}>
                            Nenhum produto cadastrado.
                        </Text>

                    ) : (

                        <FlatList
                            data={products}
                            keyExtractor={(item) =>
                                item.idproduto.toString()
                            }
                            renderItem={({ item }) => (

                                <TouchableOpacity
                                    onPress={() =>
                                        escolherProduto(item)
                                    }
                                    style={styles.productItem}
                                >

                                    <Text style={styles.productName}>
                                        {item.nome}
                                    </Text>

                                    <Text style={styles.stock}>
                                        Estoque: {item.estoqueatual}
                                    </Text>

                                </TouchableOpacity>
                            )}
                        />

                    )}

                </View>
            )}

            <TouchableOpacity
                onPress={() => setIsScannerOpen(true)}
                style={styles.scannerButton}
            >

                <Text style={styles.buttonText}>
                    Escanear QR Code
                </Text>

            </TouchableOpacity>

            {product && (

                <View>

                    <Text style={styles.selectedTitle}>
                        Produto selecionado
                    </Text>

                    <Text style={styles.productSelected}>
                        {product.nome}
                    </Text>

                    <Text style={styles.stockSelected}>
                        Estoque atual: {product.estoqueatual}
                    </Text>

                    <TextInput
                        placeholder="Quantidade"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={quantity}
                        onChangeText={setQuantity}
                        style={styles.input}
                    />

                    <TouchableOpacity
                        onPress={sair}
                        style={styles.exitButton}
                    >

                        <Text style={styles.buttonText}>
                            Confirmar Saída
                        </Text>

                    </TouchableOpacity>

                </View>
            )}

            <QRCodeScannerModal
                visible={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onReadCode={handleReadQRCode}
            />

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
        color: '#FFFFFF',
        fontSize: 30,
        fontWeight: 'bold',
        marginTop: 50,
        marginBottom: 25
    },

    selectButton: {
        backgroundColor: '#2563EB',
        padding: 18,
        borderRadius: 12
    },

    scannerButton: {
        backgroundColor: '#475569',
        padding: 18,
        borderRadius: 12,
        marginTop: 15
    },

    buttonText: {
        color: '#FFFFFF',
        textAlign: 'center',
        fontWeight: 'bold',
        fontSize: 16
    },

    productList: {
        backgroundColor: '#1E293B',
        borderRadius: 12,
        marginTop: 15,
        maxHeight: 250
    },

    productItem: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#334155'
    },

    productName: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: 'bold'
    },

    stock: {
        color: '#94A3B8',
        marginTop: 5
    },

    emptyText: {
        color: '#94A3B8',
        textAlign: 'center',
        padding: 20
    },

    selectedTitle: {
        color: '#94A3B8',
        fontSize: 15,
        marginTop: 30
    },

    productSelected: {
        color: '#FFFFFF',
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 5
    },

    stockSelected: {
        color: '#94A3B8',
        fontSize: 16,
        marginTop: 8
    },

    input: {
        backgroundColor: '#1E293B',
        color: '#FFFFFF',
        padding: 18,
        borderRadius: 12,
        marginTop: 25,
        fontSize: 16
    },

    exitButton: {
        backgroundColor: '#DC2626',
        padding: 18,
        borderRadius: 12,
        marginTop: 20
    }

});