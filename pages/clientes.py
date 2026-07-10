import streamlit as st
import pandas as pd

from services.cliente import buscar_clientes
from assets.styles import aplicar_css


st.set_page_config(
    page_title="Clientes",
    layout="wide"
)


# =========================================
# CSS
# =========================================

aplicar_css()


# =========================================
# HEADER
# =========================================

st.title("Clientes")
st.caption("Base completa de clientes cadastrados no HORIZON CRM.")


# =========================================
# DADOS
# =========================================

df = buscar_clientes()


# =========================================
# TRATAMENTO
# =========================================

if df.empty:
    st.info("Nenhum cliente cadastrado.")
    st.stop()


colunas_exibir = [
    "id",
    "nome",
    "segmento",
    "valor",
    "telefone",
    "email",
    "cep",
    "endereco",
    "cidade",
    "uf",
    "etapa",
    "status",
    "cor",
    "responsavel_nome",
    "created_at"
]

colunas_existentes = [
    coluna for coluna in colunas_exibir
    if coluna in df.columns
]

df_exibicao = df[colunas_existentes].copy()



# =========================================
# TABELA PRINCIPAL
# =========================================

st.subheader("Tabela geral de clientes")

st.dataframe(
    df_exibicao,
    width="stretch",
    height=650
)


# =========================================
# DOWNLOAD CSV
# =========================================

csv = df_exibicao.to_csv(
    index=False,
    sep=";",
    encoding="utf-8-sig"
)

st.download_button(
    label="Baixar clientes em CSV",
    data=csv,
    file_name="clientes_horizonCRM.csv",
    mime="text/csv",
    width="stretch"
)