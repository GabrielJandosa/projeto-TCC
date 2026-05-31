import streamlit as st
import pandas as pd
import folium
from streamlit_folium import st_folium
from geopy.geocoders import Nominatim
import requests

from services.cliente import (
    buscar_clientes,
    cadastrar_cliente,
    deletar_cliente,
    atualizar_cliente
)

from database import buscar_oportunidades


# =========================================
# CONFIG
# =========================================

st.set_page_config(
    page_title="GeoCRM",
    layout="wide"
)

# =========================================
# SESSION
# =========================================

if "cliente_editando" not in st.session_state:
    st.session_state.cliente_editando = None


# =========================================
# CSS
# =========================================

st.markdown("""

<style>

/* ========================================
FUNDO
======================================== */

.stApp {

    background-color: #0F172A;

    color: white;

}


/* ========================================
SIDEBAR
======================================== */

section[data-testid="stSidebar"] {

    background-color: #111827;

    border-right: 1px solid rgba(255,255,255,0.08);

}


/* ========================================
TEXTOS
======================================== */

h1, h2, h3, h4, h5, h6, p, span, label {

    color: white !important;

}


/* ========================================
CARDS KPI
======================================== */

div[data-testid="metric-container"] {

    background: #1E293B;

    border: 1px solid rgba(255,255,255,0.06);

    padding: 22px;

    border-radius: 18px;

    box-shadow:
        0 8px 24px rgba(0,0,0,0.25);

}


/* ========================================
MAPA
======================================== */

iframe {

    border-radius: 18px;

    overflow: hidden;

    border: 1px solid rgba(255,255,255,0.06);

}


/* ========================================
PAINEL CLIENTE
======================================== */

.client-panel {

    background: #1E293B;

    border-radius: 6px;

    padding: 6px;

    border: 1px solid rgba(255,255,255,0.06);
            
    text-align: center;

}


/* ========================================
BOTÕES
======================================== */

.stButton > button {

    border-radius: 12px;

    height: 42px;

    border: none;

    font-weight: 600;

    background: #2563EB;

    color: white;

}

.stButton > button:hover {

    background: #1D4ED8;

}


/* ========================================
INPUTS
======================================== */

.stTextInput input,
.stNumberInput input,
.stSelectbox div[data-baseweb="select"] {

    background: #111827 !important;

    color: white !important;

    border-radius: 12px !important;

    border: 1px solid rgba(255,255,255,0.25) !important;

}


/* ========================================
TABELA
======================================== */

[data-testid="stDataFrame"] {
            
    background: #111827 !important;
        
    border-radius: 18px;

    overflow: hidden;

    border: 1px solid rgba(255,255,255,0.06);

}


/* ========================================
REMOVE STREAMLIT
======================================== */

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

st.title("GeoCRM")

st.caption(
    "Plataforma Geoespacial de Inteligência Comercial"
)


# =========================================
# GEO
# =========================================

geolocator = Nominatim(user_agent="geocrm")


# =========================================
# FUNÇÕES
# =========================================

def buscar_dados_por_cep(cep):

    try:

        cep = cep.replace("-", "").strip()

        url = f"https://viacep.com.br/ws/{cep}/json/"

        response = requests.get(url)

        if response.status_code != 200:
            return None

        data = response.json()

        if "erro" in data:
            return None

        endereco = f"""
        {data.get('logradouro', '')},
        {data.get('bairro', '')},
        {data.get('localidade', '')},
        {data.get('uf', '')},
        Brasil
        """

        return {
            "endereco": endereco,
            "cidade": data.get("localidade"),
            "uf": data.get("uf")
        }

    except:
        return None


def buscar_coordenadas(endereco, cidade=None, uf=None):

    try:

        location = geolocator.geocode(endereco)

        if location:

            return (
                location.latitude,
                location.longitude
            )

        if cidade and uf:

            fallback = f"{cidade}, {uf}, Brasil"

            location = geolocator.geocode(fallback)

            if location:

                return (
                    location.latitude,
                    location.longitude
                )

        return None, None

    except:

        return None, None


def obter_oportunidade(segmento, mercado_df):

    oportunidade = mercado_df[
        mercado_df["grupo"] == segmento
    ]

    if not oportunidade.empty:
        return oportunidade.iloc[0]["oportunidade"]

    return "-"


# =========================================
# DADOS
# =========================================

df = buscar_clientes()

mercado_df = buscar_oportunidades()


# =========================================
# SIDEBAR
# =========================================

st.sidebar.subheader("Novo Cliente")

with st.sidebar.form("form_cliente"):

    nome = st.text_input("Nome")

    telefone = st.text_input("Telefone")

    email = st.text_input("Email")

    cep = st.text_input("CEP")

    valor = st.number_input(
        "Valor",
        min_value=0.0,
        step=100.0
    )

    segmentos = sorted(
        mercado_df["grupo"].dropna().unique().tolist()
    )

    segmento = st.selectbox(
        "Segmento",
        segmentos
    )

    etapa = st.selectbox(
        "Etapa",
        [
            "Frio",
            "Quente",
            "Ganhou",
            "Perdeu"
        ]
    )

    cor = st.selectbox(
        "Cor",
        [
            "blue",
            "green",
            "red",
            "orange",
            "purple"
        ]
    )

    salvar = st.form_submit_button(
        "Cadastrar Cliente",
        width="stretch"
    )

    if salvar:

        dados_cep = buscar_dados_por_cep(cep)

        if dados_cep:

            endereco = dados_cep["endereco"]

            cidade = dados_cep["cidade"]

            uf = dados_cep["uf"]

            lat, lng = buscar_coordenadas(
                endereco,
                cidade,
                uf
            )

            if lat is None or lng is None:

                st.error(
                    "Não foi possível localizar endereço."
                )

                st.stop()

            cadastrar_cliente(
                nome=nome,
                segmento=segmento,
                valor=valor,
                telefone=telefone,
                email=email,
                cep=cep,
                endereco=endereco,
                cidade=cidade,
                uf=uf,
                lat=lat,
                lng=lng,
                responsavel_id=1,
                etapa=etapa,
                status="Lead",
                cor=cor
            )

            st.success("Cliente cadastrado")

            st.rerun()


# =========================================
# FILTROS
# =========================================

st.sidebar.markdown("---")

segmento_filtro = st.sidebar.selectbox(
    "Segmento",
    ["Todos"] + sorted(df["segmento"].dropna().unique().tolist())
)

oportunidades_lista = sorted(
    mercado_df["oportunidade"]
    .dropna()
    .unique()
    .tolist()
)

oportunidade_filtro = st.sidebar.selectbox(
    "Oportunidade",
    ["Todos"] + oportunidades_lista
)

if segmento_filtro != "Todos":

    df = df[
        df["segmento"] == segmento_filtro
    ]

if oportunidade_filtro != "Todos":

    segmentos_validos = mercado_df[
        mercado_df["oportunidade"] == oportunidade_filtro
    ]["grupo"].tolist()

    df = df[
        df["segmento"].isin(segmentos_validos)
    ]


# =========================================
# KPIS
# =========================================

segmento_dominante = "-"

quantidade_segmento = 0

if not df.empty:

    segmento_count = (
        df["segmento"]
        .value_counts()
    )

    segmento_dominante = segmento_count.index[0]

    quantidade_segmento = segmento_count.iloc[0]

pesos = {

    "Alta": 4,
    "Média Alta": 3,
    "Média": 2,
    "Baixa": 1

}

scores = []

for _, row in df.iterrows():

    oportunidade = obter_oportunidade(
        row["segmento"],
        mercado_df
    )

    if oportunidade in pesos:
        scores.append(
            pesos[oportunidade]
        )

if len(scores) > 0:

    media = sum(scores) / len(scores)

else:

    media = 0

if media >= 3.5:

    qualidade_carteira = "Carteira Forte"

elif media >= 2:

    qualidade_carteira = "Carteira Média"

else:

    qualidade_carteira = "Carteira Fraca"


col1, col2, col3, col4 = st.columns(4)

with col1:
    st.metric("Clientes", len(df))

with col2:
    st.metric(
        "Valor Total",
        f"R$ {df['valor'].sum():,.0f}"
    )

with col3:

    st.metric(
        "Segmento Dominante",
        segmento_dominante
    )

    st.caption(
        f"{quantidade_segmento} clientes"
    )

with col4:

    st.metric(
        "Qualidade da Carteira",
        qualidade_carteira
    )


# =========================================
# LAYOUT
# =========================================

mapa_col, detalhe_col = st.columns([3, 1])


# =========================================
# MAPA
# =========================================

with mapa_col:

    mapa = folium.Map(
        location=[-20.8113, -49.3758],
        zoom_start=11,
        tiles="OpenStreetMap"
    )

    for _, cliente in df.iterrows():

        if (
            pd.isna(cliente["lat"])
            or pd.isna(cliente["lng"])
        ):
            continue

        popup = f"""
        <b>{cliente['nome']}</b><br>
        Segmento: {cliente['segmento']}<br>
        Valor: R$ {cliente['valor']}
        """

        folium.Marker(

            location=[
                cliente["lat"],
                cliente["lng"]
            ],

            popup=popup,

            tooltip=f"{cliente['id']}|{cliente['nome']}",

            icon=folium.Icon(
                color=cliente["cor"],
                icon="circle"
            )

        ).add_to(mapa)

    mapa_evento = st_folium(
        mapa,
        width="100%",
        height=820,
        returned_objects=["last_object_clicked_tooltip"]
    )


# =========================================
# CLIENTE
# =========================================

with detalhe_col:

    st.markdown("""
    <div class="client-panel">
                Dados do cliente
    </div>
    """, unsafe_allow_html=True)
    

    cliente_clicado_id = None

    if mapa_evento and mapa_evento.get("last_object_clicked_tooltip"):

        tooltip = mapa_evento["last_object_clicked_tooltip"]

        if "|" in tooltip:

            cliente_clicado_id = int(
                tooltip.split("|")[0]
            )

    if cliente_clicado_id:

        cliente_info = df[
            df["id"] == cliente_clicado_id
        ].iloc[0]

        st.subheader(cliente_info["nome"])

        st.write(f"Cidade: {cliente_info['cidade']}")

        st.write(f"Telefone: {cliente_info['telefone']}")

        st.write(f"Email: {cliente_info['email']}")

        st.write(f"Valor: R$ {cliente_info['valor']}")

        st.write(f"Etapa: {cliente_info['etapa']}")

        st.write(f"Cor: {cliente_info['cor']}")

        oportunidade_cliente = obter_oportunidade(
            cliente_info["segmento"],
            mercado_df
        )

        st.write(f"Oportunidade: {oportunidade_cliente}")

        st.markdown("---")

        col_btn1, col_btn2 = st.columns(2)

        with col_btn1:

            if st.button(
                "Editar",
                width="stretch"
            ):

                st.session_state.cliente_editando = cliente_info["id"]

        with col_btn2:

            if st.button(
                "Deletar",
                type="primary",
                width="stretch"
            ):

                deletar_cliente(
                    int(cliente_info["id"])
                )

                st.success("Cliente deletado")

                st.rerun()

        if st.session_state.cliente_editando == cliente_info["id"]:

            st.markdown("---")

            telefone_edit = st.text_input(
                "Telefone",
                value=cliente_info["telefone"]
            )

            email_edit = st.text_input(
                "Email",
                value=cliente_info["email"]
            )

            valor_edit = st.number_input(
                "Valor",
                value=float(cliente_info["valor"])
            )

            etapa_edit = st.selectbox(
                "Etapa",
                [
                    "Frio",
                    "Quente",
                    "Ganhou",
                    "Perdeu"
                ],
                index=[
                    "Frio",
                    "Quente",
                    "Ganhou",
                    "Perdeu"
                ].index(cliente_info["etapa"])
            )

            cor_edit = st.selectbox(
                "Cor",
                [
                    "blue",
                    "green",
                    "red",
                    "orange",
                    "purple"
                ],
                index=[
                    "blue",
                    "green",
                    "red",
                    "orange",
                    "purple"
                ].index(cliente_info["cor"])
            )

            salvar_col, cancelar_col = st.columns(2)

            with salvar_col:

                if st.button(
                    "Salvar",
                    width="stretch"
                ):

                    atualizar_cliente(

                        cliente_id=int(cliente_info["id"]),

                        telefone=telefone_edit,

                        email=email_edit,

                        valor=valor_edit,

                        etapa=etapa_edit,

                        cor=cor_edit

                    )

                    st.session_state.cliente_editando = None

                    st.success("Cliente atualizado")

                    st.rerun()

            with cancelar_col:

                if st.button(
                    "Cancelar",
                    width="stretch"
                ):

                    st.session_state.cliente_editando = None

                    st.rerun()

    else:

        st.write("Selecione um cliente no mapa.")

    st.markdown("""
    </div>
    """, unsafe_allow_html=True)


# =========================================
# TABELA
# =========================================

st.markdown("---")

tabela = df.copy()

tabela["oportunidade"] = tabela["segmento"].apply(
    lambda x: obter_oportunidade(x, mercado_df)
)

st.dataframe(
    tabela[
        [
            "id",
            "nome",
            "segmento",
            "cidade",
            "valor",
            "etapa",
            "oportunidade"
        ]
    ],
    width="stretch"
)