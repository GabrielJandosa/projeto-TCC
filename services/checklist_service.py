import pandas as pd
from sqlalchemy import text
from database import engine


CHECKLIST_ETAPAS = {
    "Frio": [
        "Primeiro contato",
        "Envio de material comercial",
        "Identificar maquininha atual",
        "Agendar próximo contato",
    ],
    "Morno": [
        "Coletar dados de faturamento",
        "Coletar taxas atuais",
        "Identificar principal necessidade do cliente",
        "Montar proposta",
        "Agendar follow-up",
    ],
    "Quente": [
        "Realizar negociação final",
        "Receber documentos",
        "Ativar cliente",
        "Agendar retorno de manutenção",
    ],
}


def criar_tabela_checklist():
    query = text("""
        CREATE TABLE IF NOT EXISTS checklist_funil (
            id SERIAL PRIMARY KEY,
            cliente_id INTEGER NOT NULL,
            etapa VARCHAR(20) NOT NULL,
            item_index INTEGER NOT NULL,
            concluido BOOLEAN DEFAULT FALSE,
            updated_at TIMESTAMP DEFAULT NOW(),
            UNIQUE(cliente_id, etapa, item_index)
        )
    """)
    with engine.begin() as conn:
        conn.execute(query)


def buscar_checklist(cliente_id, etapa):
    try:
        query = """
            SELECT item_index, concluido
            FROM checklist_funil
            WHERE cliente_id = %(cliente_id)s AND etapa = %(etapa)s
        """
        df = pd.read_sql(query, engine, params={"cliente_id": int(cliente_id), "etapa": etapa})

        itens = CHECKLIST_ETAPAS.get(etapa, [])
        resultado = []

        for i, texto in enumerate(itens):
            concluido = False
            row = df[df["item_index"] == i]
            if not row.empty:
                concluido = bool(row.iloc[0]["concluido"])
            resultado.append({"index": i, "texto": texto, "concluido": concluido})

        return resultado

    except Exception:
        return [
            {"index": i, "texto": t, "concluido": False}
            for i, t in enumerate(CHECKLIST_ETAPAS.get(etapa, []))
        ]


def toggle_checklist(cliente_id, etapa, item_index, concluido):
    query = text("""
        INSERT INTO checklist_funil (cliente_id, etapa, item_index, concluido, updated_at)
        VALUES (:cliente_id, :etapa, :item_index, :concluido, NOW())
        ON CONFLICT (cliente_id, etapa, item_index)
        DO UPDATE SET concluido = :concluido, updated_at = NOW()
    """)
    with engine.begin() as conn:
        conn.execute(query, {
            "cliente_id": int(cliente_id),
            "etapa": etapa,
            "item_index": int(item_index),
            "concluido": concluido,
        })


def calcular_progresso(cliente_id, etapa):
    checklist = buscar_checklist(cliente_id, etapa)
    if not checklist:
        return 0.0
    total = len(checklist)
    concluidos = sum(1 for item in checklist if item["concluido"])
    return concluidos / total


def buscar_progresso_todos(df_clientes):
    """
    Retorna DataFrame com cliente_id, etapa, progresso (0.0 a 1.0).
    Usado para calcular quem está mais perto de avançar no funil.
    """
    etapas_com_checklist = set(CHECKLIST_ETAPAS.keys())
    registros = []

    for _, row in df_clientes.iterrows():
        etapa = row["etapa"]
        if etapa not in etapas_com_checklist:
            continue
        progresso = calcular_progresso(int(row["id"]), etapa)
        registros.append({
            "id": int(row["id"]),
            "nome": row["nome"],
            "etapa_atual": etapa,
            "progresso": progresso,
        })

    if not registros:
        return pd.DataFrame(columns=["id", "nome", "etapa_atual", "progresso"])

    return pd.DataFrame(registros)
