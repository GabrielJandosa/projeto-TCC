from sqlalchemy import create_engine
import pandas as pd

# 🔥 CONFIGURAÇÃO POSTGRESQL
USER = "postgres"
PASSWORD = "lagalaga76"
HOST = "localhost"
PORT = "5432"
DATABASE = "geocrm"

# 🔥 STRING DE CONEXÃO
DATABASE_URL = (
    f"postgresql+psycopg2://{USER}:{PASSWORD}@{HOST}:{PORT}/{DATABASE}"
)

# 🔥 ENGINE
engine = create_engine(DATABASE_URL)

# 🔥 TESTAR CONEXÃO
def testar_conexao():
    try:
        with engine.connect() as conn:
            return "Conexão realizada com sucesso!"
    except Exception as e:
        return str(e)

# 🔥 BUSCAR CLIENTES
def buscar_clientes():
    query = "SELECT * FROM clientes"
    return pd.read_sql(query, engine)

# 🔥 BUSCAR USUÁRIOS
def buscar_usuarios():
    query = "SELECT * FROM usuarios"
    return pd.read_sql(query, engine)

# 🔥 BUSCAR OPORTUNIDADES
def buscar_oportunidades():
    query = "SELECT * FROM oportunidades_mercado"
    return pd.read_sql(query, engine)