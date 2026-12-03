
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'l_tech',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// =====================================
// CRIAR TABELA DE HISTÓRICO
// =====================================

async function criarTabelaHistorico() {
    await db.query(`
        CREATE TABLE IF NOT EXISTS movimentacoes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            produto_id INT NOT NULL,
            tipo VARCHAR(20) NOT NULL,
            quantidade INT NOT NULL,
            data DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

// =====================================
// LOGIN
// =====================================

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Informe o email e a senha.'
        });
    }

    try {
        const [clientes] = await db.query(
            `SELECT idcliente, nome, email
             FROM cliente
             WHERE email = ? AND senha = ?
             LIMIT 1`,
            [email.trim(), password]
        );

        if (clientes.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email ou senha incorretos.'
            });
        }

        return res.json({
            success: true,
            message: 'Login realizado com sucesso!',
            cliente: clientes[0]
        });

    } catch (error) {
        console.log('ERRO LOGIN:', error);

        return res.status(500).json({
            success: false,
            message: 'Erro ao realizar login.'
        });
    }
});

// =====================================
// ALTERAR SENHA
// =====================================

app.put('/api/alterar-senha', async (req, res) => {
    try {
        const { email, currentPassword, newPassword } = req.body;

        if (!email || !currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Preencha todos os campos.'
            });
        }

        if (
            typeof newPassword !== 'string' ||
            newPassword.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: 'A nova senha deve ter pelo menos 8 caracteres.'
            });
        }

        const [clientes] = await db.query(
            `SELECT idcliente, senha
             FROM cliente
             WHERE email = ?
             ORDER BY idcliente DESC`,
            [email.trim()]
        );

        if (clientes.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuário não encontrado.'
            });
        }

        const cliente = clientes.find(
            usuario => usuario.senha === currentPassword
        );

        if (!cliente) {
            return res.status(401).json({
                success: false,
                message: 'A senha atual está incorreta.'
            });
        }

        await db.query(
            `UPDATE cliente
             SET senha = ?
             WHERE idcliente = ?`,
            [newPassword, cliente.idcliente]
        );

        return res.json({
            success: true,
            message: 'Senha alterada com sucesso!'
        });

    } catch (error) {
        console.log('ERRO AO ALTERAR SENHA:', error);

        return res.status(500).json({
            success: false,
            message: 'Erro interno ao alterar senha.'
        });
    }
});

// =====================================
// PRODUTOS
// =====================================

app.get('/api/products', async (req, res) => {
    try {
        const [products] = await db.query(
            'SELECT * FROM produto ORDER BY nome ASC'
        );

        return res.json(products);

    } catch (error) {
        console.log('ERRO PRODUTOS:', error);

        return res.status(500).json({
            message: 'Erro ao buscar produtos.'
        });
    }
});

app.get('/api/products/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: 'ID inválido.'
            });
        }

        const [rows] = await db.query(
            'SELECT * FROM produto WHERE idproduto = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Produto não encontrado.'
            });
        }

        return res.json(rows[0]);

    } catch (error) {
        console.log('ERRO PRODUTO:', error);

        return res.status(500).json({
            message: 'Erro ao buscar produto.'
        });
    }
});

// =====================================
// FORNECEDORES
// =====================================

app.get('/api/fornecedores', async (req, res) => {
    try {
        const [fornecedores] = await db.query(`
            SELECT
                idfornecedor,
                nome,
                cnpj,
                telefone,
                email,
                endereco,
                produto_fornecido
            FROM fornecedor
            ORDER BY nome ASC
        `);

        return res.json({
            sucesso: true,
            fornecedores
        });

    } catch (error) {
        console.log('ERRO FORNECEDORES:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao buscar fornecedores.'
        });
    }
});

app.post('/api/fornecedores', async (req, res) => {
    try {
        const {
            nome,
            cnpj,
            telefone,
            email,
            endereco,
            produto_fornecido
        } = req.body;

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Informe o nome do fornecedor.'
            });
        }

        const [resultado] = await db.query(`
            INSERT INTO fornecedor (
                nome,
                cnpj,
                telefone,
                email,
                endereco,
                produto_fornecido
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            nome.trim(),
            cnpj || null,
            telefone || null,
            email || null,
            endereco || null,
            produto_fornecido || null
        ]);

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Fornecedor cadastrado com sucesso!',
            idfornecedor: resultado.insertId
        });

    } catch (error) {
        console.log('ERRO CADASTRO FORNECEDOR:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao cadastrar fornecedor.'
        });
    }
});

// =====================================
// CLIENTES
// =====================================

app.get('/api/clientes', async (req, res) => {
    try {
        const busca = String(req.query.busca || '').trim();

        const [clientes] = await db.query(`
            SELECT
                idcliente,
                nome,
                cpf,
                email,
                telefone
            FROM cliente
            WHERE nome LIKE ?
               OR cpf LIKE ?
               OR email LIKE ?
            ORDER BY nome ASC
        `, [
            `%${busca}%`,
            `%${busca}%`,
            `%${busca}%`
        ]);

        return res.json({
            sucesso: true,
            clientes
        });

    } catch (error) {
        console.log('ERRO AO BUSCAR CLIENTES:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao buscar clientes.'
        });
    }
});

app.get('/api/clientes/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'ID inválido.'
            });
        }

        const [clientes] = await db.query(`
            SELECT
                idcliente,
                nome,
                cpf,
                email,
                telefone
            FROM cliente
            WHERE idcliente = ?
        `, [id]);

        if (clientes.length === 0) {
            return res.status(404).json({
                sucesso: false,
                mensagem: 'Cliente não encontrado.'
            });
        }

        return res.json({
            sucesso: true,
            cliente: clientes[0]
        });

    } catch (error) {
        console.log('ERRO AO BUSCAR CLIENTE:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao buscar cliente.'
        });
    }
});

app.post('/api/clientes', async (req, res) => {
    try {
        const {
            nome,
            cpf,
            email,
            telefone,
            senha
        } = req.body;

        if (
            typeof nome !== 'string' ||
            !nome.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            typeof senha !== 'string' ||
            senha.length < 8
        ) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Informe nome, email e senha com pelo menos 8 caracteres.'
            });
        }

        const [resultado] = await db.query(`
            INSERT INTO cliente (
                nome,
                cpf,
                email,
                telefone,
                senha
            )
            VALUES (?, ?, ?, ?, ?)
        `, [
            nome.trim(),
            cpf || null,
            email.trim(),
            telefone || null,
            senha
        ]);

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Cliente cadastrado com sucesso!',
            idcliente: resultado.insertId
        });

    } catch (error) {
        console.log('ERRO AO CADASTRAR CLIENTE:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao cadastrar cliente. Verifique os dados informados.'
        });
    }
});

app.put('/api/clientes/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        const {
            nome,
            cpf,
            email,
            telefone,
            senha
        } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'ID inválido.'
            });
        }

        if (
            typeof nome !== 'string' ||
            !nome.trim() ||
            typeof email !== 'string' ||
            !email.trim()
        ) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Nome e email são obrigatórios.'
            });
        }

        const [existente] = await db.query(
            'SELECT idcliente FROM cliente WHERE idcliente = ?',
            [id]
        );

        if (existente.length === 0) {
            return res.status(404).json({
                sucesso: false,
                mensagem: 'Cliente não encontrado.'
            });
        }

        if (senha && senha.trim()) {
            if (senha.length < 8) {
                return res.status(400).json({
                    sucesso: false,
                    mensagem: 'A senha deve ter pelo menos 8 caracteres.'
                });
            }

            await db.query(`
                UPDATE cliente
                SET
                    nome = ?,
                    cpf = ?,
                    email = ?,
                    telefone = ?,
                    senha = ?
                WHERE idcliente = ?
            `, [
                nome.trim(),
                cpf || null,
                email.trim(),
                telefone || null,
                senha,
                id
            ]);

        } else {
            await db.query(`
                UPDATE cliente
                SET
                    nome = ?,
                    cpf = ?,
                    email = ?,
                    telefone = ?
                WHERE idcliente = ?
            `, [
                nome.trim(),
                cpf || null,
                email.trim(),
                telefone || null,
                id
            ]);
        }

        return res.json({
            sucesso: true,
            mensagem: 'Cliente atualizado com sucesso!'
        });

    } catch (error) {
        console.log('ERRO AO EDITAR CLIENTE:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao atualizar cliente.'
        });
    }
});

app.delete('/api/clientes/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'ID inválido.'
            });
        }

        const [resultado] = await db.query(
            'DELETE FROM cliente WHERE idcliente = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                sucesso: false,
                mensagem: 'Cliente não encontrado.'
            });
        }

        return res.json({
            sucesso: true,
            mensagem: 'Cliente excluído com sucesso!'
        });

    } catch (error) {
        console.log('ERRO AO EXCLUIR CLIENTE:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível excluir o cliente. Verifique se existem registros relacionados.'
        });
    }
});

// =====================================
// AGENDA
// =====================================

app.get('/api/agenda', async (req, res) => {
    try {
        const [eventos] = await db.query(`
            SELECT
                idagenda,
                titulo,
                descricao,
                DATE_FORMAT(data_evento, '%Y-%m-%d') AS data_evento
            FROM agenda
            ORDER BY data_evento ASC
        `);

        return res.json({
            sucesso: true,
            eventos
        });

    } catch (error) {
        console.log('ERRO AO BUSCAR AGENDA:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao buscar compromissos.'
        });
    }
});

app.post('/api/agenda', async (req, res) => {
    try {
        const {
            titulo,
            descricao,
            data_evento
        } = req.body;

        if (
            typeof titulo !== 'string' ||
            !titulo.trim() ||
            typeof data_evento !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(data_evento)
        ) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Informe um título e uma data válida.'
            });
        }

        const [resultado] = await db.query(`
            INSERT INTO agenda (
                titulo,
                descricao,
                data_evento
            )
            VALUES (?, ?, ?)
        `, [
            titulo.trim(),
            descricao || null,
            data_evento
        ]);

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Compromisso cadastrado com sucesso!',
            idagenda: resultado.insertId
        });

    } catch (error) {
        console.log('ERRO AO CADASTRAR COMPROMISSO:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao cadastrar compromisso.'
        });
    }
});

app.delete('/api/agenda/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                sucesso: false,
                mensagem: 'ID inválido.'
            });
        }

        const [resultado] = await db.query(
            'DELETE FROM agenda WHERE idagenda = ?',
            [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                sucesso: false,
                mensagem: 'Compromisso não encontrado.'
            });
        }

        return res.json({
            sucesso: true,
            mensagem: 'Compromisso excluído com sucesso!'
        });

    } catch (error) {
        console.log('ERRO AO EXCLUIR COMPROMISSO:', error);

        return res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao excluir compromisso.'
        });
    }
});

// =====================================
// MOVIMENTAÇÃO DE ESTOQUE
// =====================================

app.post('/api/stock/move', async (req, res) => {
    const {
        productId,
        type,
        quantity
    } = req.body;

    const qtd = Number(quantity);
    const idProduto = Number(productId);

    if (
        !Number.isInteger(idProduto) ||
        idProduto <= 0 ||
        !Number.isInteger(qtd) ||
        qtd <= 0 ||
        !['ENTRADA', 'SAIDA'].includes(type)
    ) {
        return res.status(400).json({
            success: false,
            message: 'Dados da movimentação inválidos.'
        });
    }

    let connection;

    try {
        connection = await db.getConnection();

        await connection.beginTransaction();

        const [rows] = await connection.query(
            `SELECT estoqueatual
             FROM produto
             WHERE idproduto = ?
             FOR UPDATE`,
            [idProduto]
        );

        if (rows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Produto não encontrado.'
            });
        }

        let estoque = Number(rows[0].estoqueatual);

        if (type === 'SAIDA') {
            if (qtd > estoque) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'Estoque insuficiente.'
                });
            }

            estoque -= qtd;
        } else {
            estoque += qtd;
        }

        await connection.query(
            `UPDATE produto
             SET estoqueatual = ?
             WHERE idproduto = ?`,
            [estoque, idProduto]
        );

        await connection.query(
            `INSERT INTO movimentacoes
             (produto_id, tipo, quantidade)
             VALUES (?, ?, ?)`,
            [idProduto, type, qtd]
        );

        await connection.commit();

        return res.json({
            success: true,
            message: 'Movimentação realizada com sucesso.',
            estoqueatual: estoque
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.log('ERRO AO MOVIMENTAR:', error);

        return res.status(500).json({
            success: false,
            message: 'Erro ao realizar movimentação.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// =====================================
// HISTÓRICO
// =====================================

app.get('/api/history', async (req, res) => {
    try {
        const [history] = await db.query(`
            SELECT
                m.id,
                p.nome AS product,
                m.tipo AS type,
                m.quantidade AS quantity,
                DATE_FORMAT(m.data, '%d/%m/%Y') AS date,
                DATE_FORMAT(m.data, '%H:%i') AS hour
            FROM movimentacoes m
            JOIN produto p
                ON p.idproduto = m.produto_id
            ORDER BY m.data DESC
        `);

        return res.json(history);

    } catch (error) {
        console.log('ERRO HISTORICO:', error);

        return res.status(500).json({
            message: 'Erro ao buscar histórico.'
        });
    }
});

// =====================================
// TESTAR CONEXÃO
// =====================================

app.get('/api/test', async (req, res) => {
    try {
        await db.query('SELECT 1');

        return res.json({
            success: true,
            message: 'Servidor e banco de dados funcionando.'
        });

    } catch (error) {
        console.log('ERRO TESTE:', error);

        return res.status(500).json({
            success: false,
            message: 'Erro na conexão com o banco de dados.'
        });
    }
});

// =====================================
// TESTAR FORNECEDORES
// =====================================

app.get('/api/teste-fornecedores', (req, res) => {
    res.json({
        sucesso: true,
        mensagem: 'Rota de fornecedores funcionando!'
    });
});

// =====================================
// INICIAR SERVIDOR
// =====================================

async function iniciarServidor() {
    try {
        await db.query('SELECT 1');

        console.log('Conexão com MySQL realizada.');

        await criarTabelaHistorico();

        console.log('Tabela movimentacoes pronta.');

        app.listen(3000, '0.0.0.0', () => {
            console.log('Servidor rodando na porta 3000.');
        });

    } catch (error) {
        console.log('ERRO AO INICIAR SERVIDOR:', error);
    }
}

iniciarServidor();
