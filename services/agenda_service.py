import pandas as pd
from sqlalchemy import text
from database import engine


def buscar_atividades():
    query = """
        SELECT
            a.*,
            c.nome AS cliente_nome,
            c.segmento AS cliente_segmento
        FROM atividades_agenda a
        LEFT JOIN clientes c
            ON a.cliente_id = c.id
        ORDER BY a.data_atividade, a.hora
    """

    return pd.read_sql(query, engine)


def cadastrar_atividade(
    titulo,
    descricao,
    data_atividade,
    hora,
    prioridade,
    tipo,
    cliente_id,
    responsavel_id
):
    query = text("""
        INSERT INTO atividades_agenda (
            titulo,
            descricao,
            data_atividade,
            hora,
            prioridade,
            tipo,
            cliente_id,
            responsavel_id
        )
        VALUES (
            :titulo,
            :descricao,
            :data_atividade,
            :hora,
            :prioridade,
            :tipo,
            :cliente_id,
            :responsavel_id
        )
    """)

    with engine.begin() as conn:
        conn.execute(query, {
            "titulo": titulo,
            "descricao": descricao,
            "data_atividade": data_atividade,
            "hora": hora,
            "prioridade": prioridade,
            "tipo": tipo,
            "cliente_id": cliente_id,
            "responsavel_id": responsavel_id
        })


def concluir_atividade(atividade_id):
    query = text("""
        UPDATE atividades_agenda
        SET status = 'Concluída'
        WHERE id = :id
    """)

    with engine.begin() as conn:
        conn.execute(query, {"id": atividade_id})


def atualizar_atividade(
    atividade_id,
    titulo,
    descricao,
    data_atividade,
    hora,
    prioridade,
    tipo,
    status
):
    query = text("""
        UPDATE atividades_agenda
        SET
            titulo = :titulo,
            descricao = :descricao,
            data_atividade = :data_atividade,
            hora = :hora,
            prioridade = :prioridade,
            tipo = :tipo,
            status = :status
        WHERE id = :id
    """)

    with engine.begin() as conn:
        conn.execute(query, {
            "id": atividade_id,
            "titulo": titulo,
            "descricao": descricao,
            "data_atividade": data_atividade,
            "hora": hora,
            "prioridade": prioridade,
            "tipo": tipo,
            "status": status
        })


def deletar_atividade(atividade_id):
    query = text("""
        DELETE FROM atividades_agenda
        WHERE id = :id
    """)

    with engine.begin() as conn:
        conn.execute(query, {"id": atividade_id})