import React, { useState, useEffect } from 'react';

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    FlatList
} from 'react-native';

import api from '../src/services/api';
import QRCodeScannerModal from '../components/QRCodeScannerModal';

export default function EntryScreen({ navigation }) {

    const [product, setProduct] = useState(null);
    const [products, setProducts] = useState([]);
    const [quantity, setQuantity] = useState('');
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [showProducts, setShowProducts] = useState(false);

    useEffect(() => {

        api.get('/products')
            .then(res => setProducts(res.data))
            .catch(err => console.log(err));

    }, []);

    const handleReadQRCode = async (data) => {

        setIsScannerOpen(false);

        try {

            const response = await api.get(`/products/${data}`);

            setProduct(response.data);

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

    const entrada = async () => {

        const qtd = Number(quantity);

        if (!product) {
            Alert.alert(
                'Erro',
                'Escolha ou escaneie um produto primeiro.'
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

        try {

            await api.post('/stock/move', {
                productId: product.idproduto,
                type: 'ENTRADA',
                quantity: qtd
            });

            Alert.alert(
                'Sucesso',
                'Entrada realizada!',
                [
                    {
                        text: 'OK',
                        onPress: () => navigation.navigate('Home')
                    }
                ]
            );

        } catch (error) {

            Alert.alert(
                'Erro',
                error.response?.data?.message ||
                'Erro ao registrar entrada.'
            );
        }
    };

    return (

        <View
            style={{
                flex: 1,
                backgroundColor: '#020617',
                padding: 20
            }}
        >

            <Text
                style={{
                    color: '#fff',
                    fontSize: 30,
                    fontWeight: 'bold',
                    marginTop: 50
                }}
            >
                Entrada de Estoque
            </Text>

            <TouchableOpacity
                onPress={() => setIsScannerOpen(true)}
                style={{
                    backgroundColor: '#2563EB',
                    padding: 18,
                    borderRadius: 12,
                    marginTop: 30
                }}
            >
                <Text
                    style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontWeight: 'bold',
                        fontSize: 16
                    }}
                >
                    Escanear QR Code
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => setShowProducts(!showProducts)}
                style={{
                    backgroundColor: '#475569',
                    padding: 18,
                    borderRadius: 12,
                    marginTop: 15
                }}
            >
                <Text
                    style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontWeight: 'bold',
                        fontSize: 16
                    }}
                >
                    Escolher Produto
                </Text>
            </TouchableOpacity>

            {showProducts && (

                <View
                    style={{
                        backgroundColor: '#1E293B',
                        borderRadius: 12,
                        marginTop: 15,
                        maxHeight: 250
                    }}
                >

                    <FlatList
                        data={products}
                        keyExtractor={item =>
                            item.idproduto.toString()
                        }
                        renderItem={({ item }) => (

                            <TouchableOpacity
                                onPress={() =>
                                    escolherProduto(item)
                                }
                                style={{
                                    padding: 16,
                                    borderBottomWidth: 1,
                                    borderBottomColor: '#334155'
                                }}
                            >

                                <Text
                                    style={{
                                        color: '#fff',
                                        fontSize: 17,
                                        fontWeight: 'bold'
                                    }}
                                >
                                    {item.nome}
                                </Text>

                                <Text
                                    style={{
                                        color: '#94A3B8',
                                        marginTop: 5
                                    }}
                                >
                                    Estoque: {item.estoqueatual}
                                </Text>

                            </TouchableOpacity>

                        )}
                    />

                </View>
            )}

            {product && (

                <>

                    <Text
                        style={{
                            color: '#fff',
                            fontSize: 20,
                            marginTop: 30
                        }}
                    >
                        {product.nome}
                    </Text>

                    <Text
                        style={{
                            color: '#22C55E',
                            marginTop: 10
                        }}
                    >
                        Estoque: {product.estoqueatual}
                    </Text>

                    <TextInput
                        placeholder="Quantidade"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={quantity}
                        onChangeText={setQuantity}
                        style={{
                            backgroundColor: '#1E293B',
                            color: '#fff',
                            padding: 18,
                            borderRadius: 12,
                            marginTop: 25
                        }}
                    />

                    <TouchableOpacity
                        onPress={entrada}
                        style={{
                            backgroundColor: '#16A34A',
                            padding: 18,
                            borderRadius: 12,
                            marginTop: 20
                        }}
                    >

                        <Text
                            style={{
                                color: '#fff',
                                textAlign: 'center',
                                fontWeight: 'bold'
                            }}
                        >
                            Confirmar Entrada
                        </Text>

                    </TouchableOpacity>

                </>

            )}

            <QRCodeScannerModal
                visible={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onReadCode={handleReadQRCode}
            />

        </View>
    );
}