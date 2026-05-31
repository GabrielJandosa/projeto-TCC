import streamlit as st
import pandas as pd

from services.cliente import buscar_clientes


st.set_page_config(
    page_title="Clientes",
    layout="wide"
)


# =========================================
# CSS
# =========================================

st.markdown("""
<style>

.stApp {
    background-color: #0B1120;
    color: white;
}

section[data-testid="stSidebar"] {
    background-color: #111827;
    border-right: 1px solid rgba(255,255,255,0.05);
}

h1, h2, h3, h4, h5, h6, p, span, label {
    color: white !important;
}

[data-testid="stDataFrame"] {
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.06);
}

.stDownloadButton > button {
    background: #2563EB;
    color: white;
    border-radius: 12px;
    border: none;
    height: 42px;
    font-weight: 600;
}

.stDownloadButton > button:hover {
    background: #1D4ED8;
}

#MainMenu {
    visibility: hidden;
}

footer {
    visibility: hidden;
}

</style>
""", unsafe_allow_html=True)


# =========================================
# HEADER
# =========================================

st.title("Clientes")
st.caption("Base completa de clientes cadastrados no GeoCRM.")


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
    file_name="clientes_geocrm.csv",
    mime="text/csv",
    width="stretch"
)