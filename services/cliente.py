import pandas as pd
from sqlalchemy import text
from database import engine


# 🔥 BUSCAR TODOS OS CLIENTES
def buscar_clientes():

    query = """
        SELECT
            c.*,
            u.nome AS responsavel_nome
        FROM clientes c
        LEFT JOIN usuarios u
            ON c.responsavel_id = u.id
        ORDER BY c.id
    """

    return pd.read_sql(query, engine)


# 🔥 CADASTRAR CLIENTE
def cadastrar_cliente(
    nome,
    segmento,
    valor,
    telefone,
    email,
    cep,
    endereco,
    cidade,
    uf,
    lat,
    lng,
    responsavel_id,
    etapa,
    status,
    cor
):

    query = text("""
        INSERT INTO clientes (
            nome,
            segmento,
            valor,
            telefone,
            email,
            cep,
            endereco,
            cidade,
            uf,
            lat,
            lng,
            responsavel_id,
            etapa,
            status,
            cor
        )
        VALUES (
            :nome,
            :segmento,
            :valor,
            :telefone,
            :email,
            :cep,
            :endereco,
            :cidade,
            :uf,
            :lat,
            :lng,
            :responsavel_id,
            :etapa,
            :status,
            :cor
        )
    """)

    with engine.begin() as conn:
        conn.execute(query, {
            "nome": nome,
            "segmento": segmento,
            "valor": valor,
            "telefone": telefone,
            "email": email,
            "cep": cep,
            "endereco": endereco,
            "cidade": cidade,
            "uf": uf,
            "lat": lat,
            "lng": lng,
            "responsavel_id": responsavel_id,
            "etapa": etapa,
            "status": status,
            "cor": cor
        })


# 🔥 DELETAR CLIENTE
def deletar_cliente(cliente_id):

    query = text("""
        DELETE FROM clientes
        WHERE id = :id
    """)

    with engine.begin() as conn:
        conn.execute(query, {
            "id": cliente_id
        })

# =========================================
# ATUALIZAR CLIENTE
# =========================================

def atualizar_cliente(
    cliente_id,
    telefone,
    email,
    valor,
    etapa,
    cor
):

    query = text("""

        UPDATE clientes
        SET
            telefone = :telefone,
            email = :email,
            valor = :valor,
            etapa = :etapa,
            cor = :cor
        WHERE id = :id

    """)

    with engine.begin() as conn:

        conn.execute(query, {

            "telefone": telefone,
            "email": email,
            "valor": valor,
            "etapa": etapa,
            "cor": cor,
            "id": cliente_id

        })

def atualizar_etapa_cliente(cliente_id, etapa):
    status = "Lead"

    if etapa == "Ganhou":
        status = "Cliente"

    elif etapa == "Perdeu":
        status = "Inativo"

    query = text("""
        UPDATE clientes
        SET
            etapa = :etapa,
            status = :status
        WHERE id = :id
    """)

    with engine.begin() as conn:
        conn.execute(query, {
            "id": cliente_id,
            "etapa": etapa,
            "status": status
        })