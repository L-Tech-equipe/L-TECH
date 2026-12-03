from flask import Flask, render_template, request, redirect, flash, session, url_for, jsonify

from flask_mail import Mail, Message

import mysql.connector

import random

app = Flask(__name__)

app.secret_key = "chave_secreta"

app.config["MAIL_SERVER"] = "smtp.gmail.com"

app.config["MAIL_PORT"] = 587

app.config["MAIL_USE_TLS"] = True

app.config["MAIL_USERNAME"] = "SEU_EMAIL_GMAIL"

app.config["MAIL_PASSWORD"] = "SENHA_DE_APP_DO_GMAIL"

mail = Mail(app)

def conectar_banco():

    conn = mysql.connector.connect(

        host="localhost",

        user="root",

        password="123456",

        database="l_tech",

        port=3306,

        use_pure=True

    )

    return conn

def criar_notificacao(tipo, mensagem):

    conn = conectar_banco()

    cursor = conn.cursor()

    cursor.execute("""

        INSERT INTO notificacao (tipo, mensagem)

        VALUES (%s, %s)

    """, (tipo, mensagem))

    conn.commit()

    cursor.close()

    conn.close()

@app.route("/")

def home():

    return render_template("index.html")

@app.route("/agenda")

def agenda():

    return render_template("agenda.html")

@app.route("/agenda/api/eventos")

def api_eventos():

    from flask import jsonify

    from datetime import datetime

    import calendar

    mes = request.args.get(

        "mes",

        datetime.now().strftime("%Y-%m")

    )

    conn = None

    cursor = None

    try:

        ano, numero_mes = map(int, mes.split("-"))

        if numero_mes < 1 or numero_mes > 12:

            raise ValueError("Mês inválido")

        primeiro_dia = f"{ano}-{numero_mes:02d}-01"

        ultimo_dia = f"{ano}-{numero_mes:02d}-{calendar.monthrange(ano, numero_mes)[1]}"

        conn = conectar_banco()

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""

            SELECT

                idagenda AS id,

                titulo,

                descricao,

                data_evento

            FROM agenda

            WHERE data_evento >= %s

              AND data_evento < DATE_ADD(%s, INTERVAL 1 DAY)

            ORDER BY data_evento ASC

        """, (primeiro_dia, ultimo_dia))

        eventos = cursor.fetchall()

        for evento in eventos:

            if evento["data_evento"]:

                evento["data_evento"] = evento["data_evento"].isoformat()

        return jsonify(eventos)

    except ValueError:

        return jsonify({"erro": "Mês inválido."}), 400

    except Exception as erro:

        print("Erro ao carregar eventos:", erro)

        return jsonify({

            "erro": "Não foi possível carregar os eventos."

        }), 500

    finally:

        if cursor:

            cursor.close()

        if conn and conn.is_connected():

            conn.close()

@app.route("/agenda/salvar", methods=["POST"])

def salvar_agenda():

    dados = request.get_json(silent=True) or request.form

    titulo = (dados.get("titulo") or "").strip()

    descricao = (dados.get("descricao") or "").strip()

    data_evento = (dados.get("data") or "").strip()

    if not titulo or not data_evento:

        return jsonify({

            "sucesso": False,

            "erro": "Informe o título e a data."

        }), 400

    try:

        from datetime import date

        data_validada = date.fromisoformat(data_evento)

    except ValueError:

        return jsonify({

            "sucesso": False,

            "erro": "Data inválida."

        }), 400

    conn = conectar_banco()

    cursor = conn.cursor()

    try:

        cursor.execute("""

            INSERT INTO agenda (titulo, descricao, data_evento)

            VALUES (%s, %s, %s)

        """, (titulo, descricao, data_validada))

        conn.commit()

        return jsonify({

            "sucesso": True,

            "id": cursor.lastrowid

        })

    except mysql.connector.Error:

        conn.rollback()

        return jsonify({

            "sucesso": False,

            "erro": "Erro ao salvar o compromisso."

        }), 500

    finally:

        cursor.close()

        conn.close()

@app.route("/agenda/deletar/<int:id>", methods=["POST"])

def deletar_agenda(id):

    conn = conectar_banco()

    cursor = conn.cursor()

    try:

        cursor.execute(

            "DELETE FROM agenda WHERE idagenda = %s",

            (id,)

        )

        if cursor.rowcount == 0:

            conn.rollback()

            return jsonify({

                "sucesso": False,

                "erro": "Compromisso não encontrado."

            }), 404

        conn.commit()

        return jsonify({"sucesso": True})

    except mysql.connector.Error:

        conn.rollback()

        return jsonify({

            "sucesso": False,

            "erro": "Erro ao excluir o compromisso."

        }), 500

    finally:

        cursor.close()

        conn.close()

@app.route("/login", methods=["GET", "POST"])

def login():

    if request.method == "GET":

        return render_template("index.html")

    email = request.form.get("email")

    senha = request.form.get("senha")

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute(

        "SELECT * FROM cliente WHERE email=%s AND senha=%s LIMIT 1",

        (email, senha)

    )

    usuario = cursor.fetchone()

    cursor.close()

    conn.close()

    if usuario:

        session["usuario_id"] = usuario["idcliente"]

        session["usuario_nome"] = usuario["nome"]

        session["usuario_email"] = usuario["email"]

        return redirect("/painel")

    flash("Email ou senha incorretos!")

    return redirect("/")

@app.route('/cadastro', methods=['GET', 'POST'])

def cadastro():

    if request.method == 'POST':

        nome = request.form['nome']

        email = request.form['email']

        senha = request.form['senha']

        if len(senha) < 8:

            flash('A senha deve ter no mínimo 8 caracteres!')

            return redirect(url_for('cadastro'))

        conexao = conectar_banco()

        cursor = conexao.cursor()

        cursor.execute(

            "INSERT INTO cliente (nome, email, senha) VALUES (%s, %s, %s)",

            (nome, email, senha)

        )

        conexao.commit()

        cursor.close()

        conexao.close()

        flash('Cadastro realizado com sucesso!')

        return redirect(url_for('login'))

    return render_template('cadastro.html')

@app.route("/empresa", methods=["GET", "POST"])

def empresa():

    if request.method == "POST":

        return redirect("/painel")

    return render_template("empresa.html")

@app.route("/painel")

def painel():

    return render_template("painel.html")

@app.route("/notificacoes")

def notificacoes():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT *

        FROM notificacao

        WHERE lida = FALSE

        ORDER BY data_criacao DESC

    """)

    lista = cursor.fetchall()

    cursor.close()

    conn.close()

    return lista

@app.route("/notificacoes/concluir/<int:id>", methods=["POST"])

def concluir_notificacao(id):

    conn = conectar_banco()

    cursor = conn.cursor()

    cursor.execute("""

        UPDATE notificacao

        SET lida = TRUE

        WHERE idnotificacao = %s

    """, (id,))

    conn.commit()

    cursor.close()

    conn.close()

    return {"sucesso": True}

@app.route("/clientes")

def clientes():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM cliente")

    lista = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template("clientes.html", clientes=lista)

@app.route("/clientes/deletar/<int:id>")

def deletar_clientes(id):

    conn = conectar_banco()

    cursor = conn.cursor()

    cursor.execute("DELETE FROM cliente WHERE idcliente=%s", (id,))

    conn.commit()

    cursor.close()

    conn.close()

    return redirect("/clientes")

@app.route("/clientes/editar/<int:id>", methods=["GET", "POST"])

def editar_clientes(id):

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    if request.method == "POST":

        nome = request.form.get("nome")

        email = request.form.get("email")

        senha = request.form.get("senha")

        cursor.execute("""

            UPDATE cliente

            SET nome=%s, email=%s, senha=%s

            WHERE idcliente=%s

        """, (nome, email, senha, id))

        conn.commit()

        cursor.close()

        conn.close()

        return redirect("/clientes")

    cursor.execute("SELECT * FROM cliente WHERE idcliente=%s", (id,))

    cliente = cursor.fetchone()

    cursor.close()

    conn.close()

    return render_template("editar_cliente.html", cliente=cliente)

@app.route("/cadastro-produtos")

def cadastro_produtos():

    return render_template("cadastro_produtos.html")

@app.route("/dados-produto")

def dados_produto():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM produto ORDER BY idproduto DESC")

    produtos = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template("dados_produto.html", produtos=produtos)

@app.route("/produto/editar/<int:id>", methods=["GET", "POST"])

def editar_produto(id):

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    if request.method == "POST":

        nome = request.form.get("nome")

        preco = request.form.get("preco")

        estoque = request.form.get("estoque")

        validade = request.form.get("validade")

        try:

            preco_decimal = float(preco.replace(",", "."))

        except (ValueError, AttributeError):

            flash("O preço deve ser um número válido.")

            cursor.close()

            conn.close()

            return redirect(f"/produto/editar/{id}")

        try:

            estoque_int = int(estoque or 0)

        except (TypeError, ValueError):

            flash("O estoque deve ser um número inteiro.")

            cursor.close()

            conn.close()

            return redirect(f"/produto/editar/{id}")

        if preco_decimal < 0:

            flash("O preço não pode ser negativo.")

            cursor.close()

            conn.close()

            return redirect(f"/produto/editar/{id}")

        if estoque_int < 0:

            flash("O estoque não pode ser negativo.")

            cursor.close()

            conn.close()

            return redirect(f"/produto/editar/{id}")

        cursor.execute("""

            UPDATE produto

            SET nome=%s,

                preco=%s,

                estoqueatual=%s,

                datasaida=%s

            WHERE idproduto=%s

        """, (

            nome,

            preco_decimal,

            estoque_int,

            validade if validade else None,

            id

        ))

        conn.commit()

        cursor.close()

        conn.close()

        flash("Produto atualizado com sucesso!")

        return redirect("/dados-produto")

    cursor.execute(

        "SELECT * FROM produto WHERE idproduto=%s",

        (id,)

    )

    produto = cursor.fetchone()

    cursor.close()

    conn.close()

    return render_template(

        "editar_produto.html",

        produto=produto

    )

@app.route("/produto/deletar/<int:id>")

def deletar_produto(id):

    conn = conectar_banco()

    cursor = conn.cursor()

    try:

        cursor.execute("""

            DELETE FROM pedido_saida

            WHERE produto_idproduto = %s

        """, (id,))

        cursor.execute("""

            DELETE FROM pedido_entrada

            WHERE produto_id = %s

        """, (id,))

        cursor.execute("""

            DELETE FROM produto

            WHERE idproduto = %s

        """, (id,))

        conn.commit()

        flash("Produto excluído com sucesso!")

    except mysql.connector.Error as erro:

        conn.rollback()

        flash("Não foi possível excluir o produto.")

        print("ERRO AO EXCLUIR PRODUTO:", erro)

    finally:

        cursor.close()

        conn.close()

    return redirect("/dados-produto")

@app.route("/produto/salvar", methods=["POST"])

def salvar_produto():

    nome = request.form.get("nome_produto")

    preco = request.form.get("preco")

    estoque = request.form.get("unidade")

    validade = request.form.get("validade")

    limite_maximo = request.form.get("limite_maximo")

    try:

        preco_decimal = float(preco.replace(",", "."))

    except (ValueError, AttributeError):

        flash("O preço deve ser um número válido.")

        return redirect("/cadastro-produtos")

    try:

        estoque_int = int(estoque)

    except (ValueError, TypeError):

        flash("O estoque deve ser um número inteiro.")

        return redirect("/cadastro-produtos")

    try:

        limite_maximo_int = int(limite_maximo)

    except (ValueError, TypeError):

        flash("O limite máximo deve ser um número inteiro.")

        return redirect("/cadastro-produtos")

    if preco_decimal < 0:

        flash("O preço não pode ser negativo.")

        return redirect("/cadastro-produtos")

    if estoque_int < 0:

        flash("O estoque não pode ser negativo.")

        return redirect("/cadastro-produtos")

    if limite_maximo_int <= 0:

        flash("O limite máximo deve ser maior que zero.")

        return redirect("/cadastro-produtos")

    if estoque_int > limite_maximo_int:

        flash("O estoque atual não pode ser maior que o limite máximo.")

        return redirect("/cadastro-produtos")

    conn = conectar_banco()

    cursor = conn.cursor()

    cursor.execute("""

        INSERT INTO produto

        (nome, preco, estoqueatual, datasaida, limite_maximo)

        VALUES (%s, %s, %s, %s, %s)

    """, (

        nome,

        preco_decimal,

        estoque_int,

        validade if validade else None,

        limite_maximo_int

    ))

    conn.commit()

    cursor.close()

    conn.close()

    criar_notificacao(

        "produto",

        f"Novo produto cadastrado: {nome}"

    )

    flash("Produto cadastrado com sucesso!")

    return redirect("/dados-produto")

@app.route("/cadastro-fornecedor")

def cadastro_fornecedor():

    return render_template("cadastro_fornecedor.html")

@app.route("/fornecedores")

def fornecedores():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM fornecedor")

    lista = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template("fornecedores.html", fornecedores=lista)

@app.route("/fornecedor/salvar", methods=["POST"])

def salvar_fornecedor():

    nome = (request.form.get("nome_fornecedor") or "").strip()

    cnpj = (request.form.get("cnpj") or "").strip()

    telefone = (request.form.get("telefone") or "").strip()

    email = (request.form.get("email") or "").strip()

    endereco = (request.form.get("endereco") or "").strip()

    produto = (request.form.get("produto_fornecido") or "").strip()

    if not all([nome, cnpj, telefone, email, endereco, produto]):

        flash("Preencha todos os campos do fornecedor.")

        return redirect("/cadastro-fornecedor")

    conn = None

    cursor = None

    try:

        conn = conectar_banco()

        cursor = conn.cursor()

        cursor.execute("""

            INSERT INTO fornecedor

            (nome, cnpj, telefone, email, endereco, produto_fornecido)

            VALUES (%s, %s, %s, %s, %s, %s)

        """, (

            nome,

            cnpj,

            telefone,

            email,

            endereco,

            produto

        ))

        conn.commit()

        flash("Fornecedor cadastrado com sucesso!")

        return redirect("/fornecedores")

    except mysql.connector.Error as erro:

        if conn:

            conn.rollback()

        print("ERRO AO CADASTRAR FORNECEDOR:", erro)

        flash("Erro ao cadastrar fornecedor.")

        return redirect("/cadastro-fornecedor")

    finally:

        if cursor:

            cursor.close()

        if conn and conn.is_connected():

            conn.close()

@app.route("/fornecedor/editar/<int:id>", methods=["GET", "POST"])

def editar_fornecedor(id):

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    if request.method == "POST":

        nome = request.form.get("nome_fornecedor")

        cnpj = request.form.get("cnpj")

        telefone = request.form.get("telefone")

        email = request.form.get("email")

        endereco = request.form.get("endereco")

        produto = request.form.get("produto_fornecido")

        cursor.execute("""

            UPDATE fornecedor

            SET

                nome=%s,

                cnpj=%s,

                telefone=%s,

                email=%s,

                endereco=%s,

                produto_fornecido=%s

            WHERE idfornecedor=%s

        """, (

            nome,

            cnpj,

            telefone,

            email,

            endereco,

            produto,

            id

        ))

        conn.commit()

        cursor.close()

        conn.close()

        return redirect("/fornecedores")

    cursor.execute("""

        SELECT *

        FROM fornecedor

        WHERE idfornecedor=%s

    """, (id,))

    fornecedor = cursor.fetchone()

    cursor.close()

    conn.close()

    return render_template(

        "editar_fornecedor.html",

        fornecedor=fornecedor

    )

@app.route("/fornecedor/deletar/<int:id>")

def deletar_fornecedor(id):

    conn = conectar_banco()

    cursor = conn.cursor()

    cursor.execute(

        "DELETE FROM fornecedor WHERE idfornecedor=%s",

        (id,)

    )

    conn.commit()

    cursor.close()

    conn.close()

    return redirect("/fornecedores")

@app.route("/relatorios", methods=["GET", "POST"])

def relatorios():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT COUNT(*) AS total_clientes FROM cliente")

    clientes = cursor.fetchone()

    cursor.execute("SELECT COUNT(*) AS total_produtos FROM produto")

    produtos = cursor.fetchone()

    cursor.execute("""

        SELECT * FROM produto

        ORDER BY idproduto DESC

        LIMIT 5

    """)

    ultimos_produtos = cursor.fetchall()

    cursor.execute("""

        SELECT * FROM produto

        WHERE estoqueatual <= 5

    """)

    estoque_baixo = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template(

        "relatorios.html",

        clientes=clientes,

        produtos=produtos,

        ultimos_produtos=ultimos_produtos,

        estoque_baixo=estoque_baixo

    )

@app.route("/pedido_saida")

def pedido_saida():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT

            ps.idsaida,

            ps.produto,

            ps.quantidade,

            ps.data_saida

        FROM pedido_saida ps

        ORDER BY ps.idsaida DESC

    """)

    saidas = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template("pedido_saida.html", saidas=saidas)

@app.route("/pedido_saida/criar", methods=["POST"])

def criar_saida():

    produto_id = request.form.get("produto")

    try:

        quantidade = int(request.form.get("quantidade"))

    except (TypeError, ValueError):

        return "Quantidade inválida"

    if quantidade <= 0:

        return "A quantidade deve ser maior que zero"

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT nome, estoqueatual

        FROM produto

        WHERE idproduto = %s

    """, (produto_id,))

    produto = cursor.fetchone()

    if not produto:

        cursor.close()

        conn.close()

        return "Produto não encontrado"

    try:

        estoque_atual = int(produto["estoqueatual"])

    except (TypeError, ValueError):

        cursor.close()

        conn.close()

        return "O estoque atual do produto é inválido"

    if quantidade > estoque_atual:

        cursor.close()

        conn.close()

        return f"Estoque insuficiente! Disponível: {estoque_atual}"

    novo_estoque = estoque_atual - quantidade

    cursor.execute("""

    INSERT INTO pedido_saida

    (quantidade, datasaida, produto_idproduto, produto, data_saida)

    VALUES (%s, CURDATE(), %s, %s, NOW())

""", (

    quantidade,

    produto_id,

    produto["nome"]

))

    cursor.execute("""

        UPDATE produto

        SET estoqueatual = %s

        WHERE idproduto = %s

    """, (novo_estoque, produto_id))

    conn.commit()

    cursor.close()

    conn.close()

    criar_notificacao(

        "pedido",

        f"Nova saída: {quantidade} unidade(s) de {produto['nome']}."

    )

    if novo_estoque <= 5:

        criar_notificacao(

            "estoque",

            f"Estoque baixo: {produto['nome']} possui {novo_estoque} unidade(s)."

        )

    return redirect("/pedido_saida")

@app.route("/pedido_entrada")

def pedido_entrada():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT

            pe.identrada,

            pe.produto_id,

            p.nome AS produto,

            pe.quantidade,

            pe.data_entrada

        FROM pedido_entrada pe

        INNER JOIN produto p

            ON pe.produto_id = p.idproduto

        ORDER BY pe.identrada DESC

    """)

    entradas = cursor.fetchall()

    cursor.execute("""

        SELECT idproduto, nome

        FROM produto

        ORDER BY nome ASC

    """)

    produtos = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template(

        "pedido_entrada.html",

        entradas=entradas,

        produtos=produtos

    )

@app.route("/pedido_entrada/criar", methods=["POST"])

def criar_entrada():

    produto_id = request.form.get("produto")

    try:

        quantidade = int(request.form.get("quantidade"))

    except (TypeError, ValueError):

        return "Quantidade inválida"

    if quantidade <= 0:

        return "A quantidade deve ser maior que zero"

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT nome, estoqueatual

        FROM produto

        WHERE idproduto = %s

    """, (produto_id,))

    produto = cursor.fetchone()

    if not produto:

        cursor.close()

        conn.close()

        return "Produto não encontrado"

    try:

        estoque_atual = int(produto["estoqueatual"])

    except (TypeError, ValueError):

        cursor.close()

        conn.close()

        return "O estoque atual do produto é inválido"

    novo_estoque = estoque_atual + quantidade

    cursor.execute("""

        INSERT INTO pedido_entrada

        (produto_id, quantidade, data_entrada)

        VALUES (%s, %s, NOW())

    """, (

        produto_id,

        quantidade

    ))

    cursor.execute("""

        UPDATE produto

        SET estoqueatual = %s

        WHERE idproduto = %s

    """, (

        novo_estoque,

        produto_id

    ))

    conn.commit()

    cursor.close()

    conn.close()

    criar_notificacao(

        "pedido",

        f"Entrada registrada: {quantidade} unidade(s) de {produto['nome']}."

    )

    if novo_estoque <= 5:

        criar_notificacao(

            "estoque",

            f"Estoque baixo: {produto['nome']} possui apenas {novo_estoque} unidade(s)."

        )

    return redirect("/pedido_entrada")

@app.route("/estoque")

def estoque():

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute("""

        SELECT idproduto, nome, estoqueatual

        FROM produto

        ORDER BY idproduto DESC

    """)

    produtos = cursor.fetchall()

    cursor.close()

    conn.close()

    return render_template("estoque.html", produtos=produtos)

@app.route("/perfil")

def perfil():

    usuario_id = session.get("usuario_id")

    if not usuario_id:

        return redirect("/")

    conn = conectar_banco()

    cursor = conn.cursor(dictionary=True)

    cursor.execute(

        "SELECT idcliente, nome, email FROM cliente WHERE idcliente = %s",

        (usuario_id,)

    )

    usuario = cursor.fetchone()

    cursor.close()

    conn.close()

    if usuario is None:

        return redirect("/")

    return render_template(

        "perfil.html",

        nome=usuario["nome"],

        email=usuario["email"]

    )

@app.route("/logout")

def logout():

    session.clear()

    return redirect("/")

@app.route("/esqueci-senha", methods=["GET", "POST"])

def esqueci_senha():

    if request.method == "POST":

        email = request.form.get("email")

        conn = conectar_banco()

        cursor = conn.cursor(dictionary=True)

        cursor.execute(

            "SELECT idcliente FROM cliente WHERE email=%s LIMIT 1",

            (email,)

        )

        usuario = cursor.fetchone()

        cursor.close()

        conn.close()

        if not usuario:

            flash("E-mail não encontrado!")

            return redirect("/esqueci-senha")

        codigo = str(random.randint(100000, 999999))

        session["codigo_recuperacao"] = codigo

        session["recuperar_id"] = usuario["idcliente"]

        mensagem = Message(

            "Código de recuperação - L-Tech",

            sender=app.config["MAIL_USERNAME"],

            recipients=[email]

        )

        mensagem.body = f"""Olá!

Seu código para redefinir a senha da L-Tech é:

{codigo}

Digite esse código na tela de recuperação de senha.

L-Tech

"""

        print("CÓDIGO GERADO:", codigo)

        mail.send(mensagem)

        return redirect("/verificar-codigo")

    return render_template("esqueci_senha.html")

@app.route("/verificar-codigo", methods=["GET", "POST"])

def verificar_codigo():

    if request.method == "POST":

        codigo = request.form.get("codigo")

        if codigo == session.get("codigo_recuperacao"):

            session["codigo_verificado"] = True

            return redirect("/redefinir-senha")

        flash("Código incorreto!")

    return render_template("verificar_codigo.html")

@app.route("/redefinir-senha", methods=["GET", "POST"])

def redefinir_senha():

    if not session.get("codigo_verificado"):

        return redirect("/esqueci-senha")

    usuario_id = session.get("recuperar_id")

    if not usuario_id:

        return redirect("/esqueci-senha")

    if request.method == "POST":

        senha = request.form.get("senha")

        confirmar_senha = request.form.get("confirmar_senha")

        if not senha or not confirmar_senha:

            flash("Preencha todos os campos!")

            return redirect("/redefinir-senha")

        if senha != confirmar_senha:

            flash("As senhas não são iguais!")

            return redirect("/redefinir-senha")

        conn = conectar_banco()

        cursor = conn.cursor()

        cursor.execute(

            """

            UPDATE cliente

            SET senha=%s

            WHERE idcliente=%s

            """,

            (senha, usuario_id)

        )

        conn.commit()

        cursor.close()

        conn.close()

        session.pop("codigo_recuperacao", None)

        session.pop("codigo_verificado", None)

        session.pop("recuperar_id", None)

        flash("Senha redefinida com sucesso!")

        return redirect("/")

    return render_template("redefinir_senha.html")

# ==========================================
# CONTROLE IOT - L-TECH
# ==========================================

IOT_TOKEN = "LTech_Controle_2026_X8K9P2"

@app.route("/controle-iot")
def controle_iot():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    conn = conectar_banco()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("""
        SELECT modo, atualizado_em
        FROM iot_controle
        WHERE id = 1
    """)

    controle = cursor.fetchone()

    cursor.close()
    conn.close()

    return render_template(
        "controle_iot.html",
        controle=controle,
        modo=controle["modo"] if controle else None
    )

@app.route("/controle-iot/modo", methods=["POST"])
def alterar_modo_iot():
    if "usuario_id" not in session:
        return redirect(url_for("login"))

    modo = request.form.get("modo")
    if modo not in ["entrada", "saida", "parado"]:
        flash("Modo de operação inválido.")
        return redirect("/controle-iot")

    if modo == "parado":
        modo = None

    conn = None
    cursor = None
    try:
        conn = conectar_banco()
        cursor = conn.cursor()
        cursor.execute("UPDATE iot_controle SET modo = %s WHERE id = 1", (modo,))
        conn.commit()
        flash("Controle IoT atualizado com sucesso.")
    except mysql.connector.Error as erro:
        if conn:
            conn.rollback()
        print("Erro ao alterar modo IoT:", erro)
        flash("Não foi possível alterar o modo do IoT.")
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

    return redirect("/controle-iot")


@app.route("/api/iot/produtos", methods=["GET"])
def listar_produtos_iot():

    if request.headers.get("X-IOT-TOKEN") != IOT_TOKEN:
        return jsonify({"erro": "Acesso não autorizado."}), 401

    conn = conectar_banco()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT idproduto, nome, estoqueatual
            FROM produto
            ORDER BY nome ASC
        """)

        produtos = cursor.fetchall()

        return jsonify(produtos)

    except Exception as erro:
        print("Erro ao listar produtos:", erro)
        return jsonify({"erro": "Erro ao buscar produtos."}), 500

    finally:
        cursor.close()
        conn.close()

@app.route("/api/iot/rfid", methods=["POST"])
def receber_rfid_iot():

    token = request.headers.get("X-IOT-TOKEN", "")

    if token != IOT_TOKEN:
        return jsonify({
            "sucesso": False,
            "erro": "Acesso não autorizado."
        }), 401

    dados = request.get_json(silent=True) or {}

    uid = (dados.get("uid") or "").strip().upper()
    modo = (dados.get("modo") or "").strip().lower()
    produto_id = dados.get("produto_id")

    if not uid or len(uid) > 30:
        return jsonify({"erro": "UID inválido."}), 400

    if modo not in ["entrada", "saida"]:
        return jsonify({"erro": "Modo inválido."}), 400

    try:
        produto_id = int(produto_id)
        if produto_id <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"erro": "Produto inválido."}), 400

    conn = None
    cursor = None

    try:
        conn = conectar_banco()
        conn.start_transaction()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT id
            FROM produto_rfid
            WHERE UPPER(uid) = %s
            LIMIT 1
        """, (uid,))

        cartao = cursor.fetchone()

        if not cartao:
            conn.rollback()
            return jsonify({
                "sucesso": False,
                "erro": "Cartão RFID não cadastrado."
            }), 404

        cursor.execute("""
            SELECT idproduto, nome, estoqueatual
            FROM produto
            WHERE idproduto = %s
            FOR UPDATE
        """, (produto_id,))

        produto = cursor.fetchone()

        if not produto:
            conn.rollback()
            return jsonify({
                "sucesso": False,
                "erro": "Produto não encontrado."
            }), 404

        estoque = int(produto["estoqueatual"] or 0)

        if modo == "saida" and estoque < 1:
            conn.rollback()
            return jsonify({
                "sucesso": False,
                "erro": "Estoque insuficiente."
            }), 409

        novo_estoque = estoque + 1 if modo == "entrada" else estoque - 1

        if modo == "entrada":
            cursor.execute("""
                INSERT INTO pedido_entrada
                    (produto_id, quantidade, data_entrada)
                VALUES (%s, 1, NOW())
            """, (produto_id,))

        else:
            cursor.execute("""
                INSERT INTO pedido_saida
                    (quantidade, datasaida, produto_idproduto,
                     produto, data_saida)
                VALUES (1, CURDATE(), %s, %s, NOW())
            """, (produto_id, produto["nome"]))

        cursor.execute("""
            UPDATE produto
            SET estoqueatual = %s
            WHERE idproduto = %s
        """, (novo_estoque, produto_id))

        conn.commit()

        try:
            criar_notificacao(
                "pedido",
                f"{modo.capitalize()} IoT: 1 unidade de {produto['nome']}."
            )

            if novo_estoque <= 5:
                criar_notificacao(
                    "estoque",
                    f"Estoque baixo: {produto['nome']} possui {novo_estoque} unidade(s)."
                )

        except Exception as erro:
            print("Erro na notificação:", erro)

        return jsonify({
            "sucesso": True,
            "modo": modo,
            "produto": produto["nome"],
            "quantidade": 1,
            "estoque_atualizado": novo_estoque
        })

    except Exception as erro:
        if conn:
            conn.rollback()

        print("Erro na integração RFID:", erro)

        return jsonify({
            "sucesso": False,
            "erro": "Erro ao registrar movimentação."
        }), 500

    finally:
        if cursor:
            cursor.close()

        if conn and conn.is_connected():
            conn.close()

@app.route("/agenda/api/notas", methods=["GET", "POST"])

def api_notas():

    conn = None

    cursor = None

    try:

        conn = conectar_banco()

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""

            CREATE TABLE IF NOT EXISTS agenda_notas (

                id INT PRIMARY KEY,

                conteudo TEXT

            )

        """)

        conn.commit()

        if request.method == "GET":

            cursor.execute(

                "SELECT conteudo FROM agenda_notas WHERE id = 1"

            )

            nota = cursor.fetchone()

            return jsonify({

                "conteudo": nota["conteudo"] if nota else ""

            })

        dados = request.get_json(silent=True) or {}

        conteudo = dados.get("conteudo", "")

        cursor.execute("""

            INSERT INTO agenda_notas (id, conteudo)

            VALUES (1, %s)

            ON DUPLICATE KEY UPDATE conteudo = VALUES(conteudo)

        """, (conteudo,))

        conn.commit()

        return jsonify({"sucesso": True})

    except Exception as erro:

        if conn:

            conn.rollback()

        print("Erro nas anotações:", erro)

        return jsonify({

            "erro": "Não foi possível processar as anotações."

        }), 500

    finally:

        if cursor:

            cursor.close()

        if conn and conn.is_connected():

            conn.close()

@app.route("/agenda/api/prioridades", methods=["GET", "POST"])

def api_prioridades():

    conn = None

    cursor = None

    try:

        conn = conectar_banco()

        cursor = conn.cursor(dictionary=True)

        cursor.execute("""

            CREATE TABLE IF NOT EXISTS agenda_prioridades (

                id INT AUTO_INCREMENT PRIMARY KEY,

                descricao VARCHAR(255) NOT NULL,

                concluida BOOLEAN NOT NULL DEFAULT FALSE

            )

        """)

        conn.commit()

        if request.method == "GET":

            cursor.execute("""

                SELECT id, descricao, concluida

                FROM agenda_prioridades

                ORDER BY id DESC

            """)

            return jsonify(cursor.fetchall())

        dados = request.get_json(silent=True) or {}

        descricao = (dados.get("descricao") or "").strip()

        if not descricao:

            return jsonify({"erro": "Informe a prioridade."}), 400

        cursor.execute("""

            INSERT INTO agenda_prioridades (descricao)

            VALUES (%s)

        """, (descricao,))

        conn.commit()

        return jsonify({

            "sucesso": True,

            "id": cursor.lastrowid

        }), 201

    except Exception as erro:

        if conn:

            conn.rollback()

        print("Erro nas prioridades:", erro)

        return jsonify({"erro": "Não foi possível carregar as prioridades."}), 500

    finally:

        if cursor:

            cursor.close()

        if conn and conn.is_connected():

            conn.close()

@app.route("/agenda/api/prioridades/<int:id>", methods=["PATCH", "DELETE"])

def gerenciar_prioridade(id):

    conn = None

    cursor = None

    try:

        conn = conectar_banco()

        cursor = conn.cursor(dictionary=True)

        if request.method == "PATCH":

            dados = request.get_json(silent=True) or {}

            concluida = dados.get("concluida")

            if not isinstance(concluida, bool):

                return jsonify({

                    "erro": "O estado de conclusão é inválido."

                }), 400

            cursor.execute("""

                UPDATE agenda_prioridades

                SET concluida = %s

                WHERE id = %s

            """, (concluida, id))

            if cursor.rowcount == 0:

                cursor.execute(

                    "SELECT id FROM agenda_prioridades WHERE id = %s",

                    (id,)

                )

                if not cursor.fetchone():

                    conn.rollback()

                    return jsonify({

                        "erro": "Prioridade não encontrada."

                    }), 404

            conn.commit()

            return jsonify({"sucesso": True})

        cursor.execute(

            "DELETE FROM agenda_prioridades WHERE id = %s",

            (id,)

        )

        if cursor.rowcount == 0:

            conn.rollback()

            return jsonify({

                "erro": "Prioridade não encontrada."

            }), 404

        conn.commit()

        return jsonify({"sucesso": True})

    except Exception as erro:

        if conn:

            conn.rollback()

        print("Erro ao gerenciar prioridade:", erro)

        return jsonify({

            "erro": "Não foi possível atualizar a prioridade."

        }), 500

    finally:

        if cursor:

            cursor.close()

        if conn and conn.is_connected():

            conn.close()

@app.route("/acessibilidade")

def acessibilidade():

    if "usuario_id" not in session:

        return redirect(url_for("login"))

    return render_template("acessibilidade.html")

if __name__ == "__main__":

    app.run(host="0.0.0.0", port=5000, debug=True)
