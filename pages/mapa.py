import streamlit as st
import pandas as pd
import folium
from streamlit_folium import st_folium
from geopy.geocoders import Nominatim
import requests
from urllib.parse import quote_plus

from services.cliente import (
    buscar_clientes,
    cadastrar_cliente,
    deletar_cliente,
    atualizar_cliente
)

from database import buscar_oportunidades

from services.checklist_service import (
    criar_tabela_checklist,
    buscar_progresso_todos,
    buscar_checklist,
    calcular_progresso,
    CHECKLIST_ETAPAS,
)

from assets.styles import aplicar_css


# =========================================
# CONFIG
# =========================================

st.set_page_config(
    page_title="Mapa Comercial",
    layout="wide"
)


# =========================================
# INIT
# =========================================

criar_tabela_checklist()


# =========================================
# SESSION
# =========================================

if "cliente_editando" not in st.session_state:
    st.session_state.cliente_editando = None

if "cliente_agenda_id" not in st.session_state:
    st.session_state.cliente_agenda_id = None


# =========================================
# CSS
# =========================================

aplicar_css()

st.markdown("""
<style>
/* Botão flutuante de cadastro usando st.button */
.st-key-btn_fab_novo_cliente {
    position: fixed !important;
    right: 28px !important;
    bottom: 28px !important;
    z-index: 999999 !important;
}

.st-key-btn_fab_novo_cliente button {
    width: 64px !important;
    height: 64px !important;
    min-width: 64px !important;
    min-height: 64px !important;
    border-radius: 50% !important;
    background: #2563EB !important;
    color: white !important;
    font-size: 34px !important;
    font-weight: 700 !important;
    padding: 0 !important;
    border: none !important;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35) !important;
    cursor: pointer !important;
}

.st-key-btn_fab_novo_cliente button:hover {
    background: #1D4ED8 !important;
    transform: scale(1.06);
}

.client-panel {
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #94A3B8;
    margin-bottom: 12px;
}
</style>
""", unsafe_allow_html=True)


# =========================================
# HEADER
# =========================================

st.title("Horizon CRM")


# =========================================
# GEO
# =========================================

geolocator = Nominatim(user_agent="Horizon CRM")


# =========================================
# ETAPAS / CORES FIXAS
# =========================================

ETAPAS_CLIENTE = [
    "Frio",
    "Morno",
    "Quente",
    "Ganhou",
    "Perdeu"
]

CORES_ETAPAS = {
    "Frio": "blue",
    "Morno": "orange",
    "Quente": "red",
    "Ganhou": "green",
    "Perdeu": "gray"
}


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

    except Exception:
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

    except Exception:

        return None, None


def obter_oportunidade(segmento, mercado_df):

    oportunidade = mercado_df[
        mercado_df["grupo"] == segmento
    ]

    if not oportunidade.empty:
        return oportunidade.iloc[0]["oportunidade"]

    return "-"


def obter_cor_por_etapa(etapa):

    return CORES_ETAPAS.get(etapa, "blue")


def obter_proxima_etapa(etapa_atual):

    fluxo = {
        "Frio": "Morno",
        "Morno": "Quente",
        "Quente": "Ganhou",
        "Ganhou": None,
        "Perdeu": None
    }

    return fluxo.get(etapa_atual)


def obter_resumo_atividades(cliente_id, etapa):

    if etapa not in CHECKLIST_ETAPAS:

        return {
            "progresso": 0,
            "progresso_pct": "0%",
            "proxima_atividade": "Não há atividades cadastradas para esta etapa.",
            "concluidos": 0,
            "total": 0,
            "proxima_etapa": obter_proxima_etapa(etapa)
        }

    try:

        checklist = buscar_checklist(
            cliente_id,
            etapa
        )

        total = len(checklist)

        if total == 0:

            return {
                "progresso": 0,
                "progresso_pct": "0%",
                "proxima_atividade": "Nenhuma atividade encontrada.",
                "concluidos": 0,
                "total": 0,
                "proxima_etapa": obter_proxima_etapa(etapa)
            }

        concluidos = sum(
            1 for item in checklist
            if item["concluido"]
        )

        pendentes = [
            item for item in checklist
            if not item["concluido"]
        ]

        if pendentes:
            proxima_atividade = pendentes[0]["texto"]
        else:
            proxima_atividade = "Todas as atividades da etapa foram concluídas."

        progresso = concluidos / total

        return {
            "progresso": progresso,
            "progresso_pct": f"{int(progresso * 100)}%",
            "proxima_atividade": proxima_atividade,
            "concluidos": concluidos,
            "total": total,
            "proxima_etapa": obter_proxima_etapa(etapa)
        }

    except Exception:

        return {
            "progresso": 0,
            "progresso_pct": "0%",
            "proxima_atividade": "Erro ao carregar atividades.",
            "concluidos": 0,
            "total": 0,
            "proxima_etapa": obter_proxima_etapa(etapa)
        }


def gerar_link_google_maps(cliente):

    try:

        if (
            "lat" in cliente.index
            and "lng" in cliente.index
            and pd.notna(cliente["lat"])
            and pd.notna(cliente["lng"])
        ):

            return f"https://www.google.com/maps/search/?api=1&query={cliente['lat']},{cliente['lng']}"

        partes_endereco = []

        if "endereco" in cliente.index and pd.notna(cliente["endereco"]):
            partes_endereco.append(str(cliente["endereco"]))

        if "cidade" in cliente.index and pd.notna(cliente["cidade"]):
            partes_endereco.append(str(cliente["cidade"]))

        if "uf" in cliente.index and pd.notna(cliente["uf"]):
            partes_endereco.append(str(cliente["uf"]))

        if "cep" in cliente.index and pd.notna(cliente["cep"]):
            partes_endereco.append(str(cliente["cep"]))

        endereco_final = ", ".join(partes_endereco)

        if not endereco_final:
            return None

        endereco_formatado = quote_plus(endereco_final)

        return f"https://www.google.com/maps/search/?api=1&query={endereco_formatado}"

    except Exception:

        return None


def limpar_texto(valor):

    if pd.isna(valor):
        return ""

    return str(valor)


def limpar_parametro_modal():

    if "novo_cliente" in st.query_params:
        del st.query_params["novo_cliente"]


# =========================================
# DADOS
# =========================================

df = buscar_clientes()

mercado_df = buscar_oportunidades()


# =========================================
# MODAL - CADASTRAR CLIENTE
# =========================================

@st.dialog("Cadastrar novo cliente", width="large")
def modal_cadastro_cliente(mercado_df):

    st.caption("Preencha os dados para cadastrar o cliente no mapa comercial.")

    nome = st.text_input(
        "Nome do cliente",
        key="cad_nome_cliente"
    )

    col1, col2 = st.columns(2)

    with col1:

        telefone = st.text_input(
            "Telefone",
            key="cad_telefone_cliente"
        )

        cep = st.text_input(
            "CEP",
            key="cad_cep_cliente"
        )

    with col2:

        email = st.text_input(
            "Email",
            key="cad_email_cliente"
        )

        valor = st.number_input(
            "Valor estimado",
            min_value=0.0,
            step=100.0,
            key="cad_valor_cliente"
        )

    segmentos = sorted(
        mercado_df["grupo"].dropna().unique().tolist()
    )

    if not segmentos:
        segmentos = ["Não informado"]

    segmento = st.selectbox(
        "Segmento",
        segmentos,
        key="cad_segmento_cliente"
    )

    etapa = st.selectbox(
        "Etapa inicial",
        ETAPAS_CLIENTE,
        index=0,
        key="cad_etapa_cliente"
    )

    st.markdown("---")

    col_salvar, col_cancelar = st.columns(2)

    with col_salvar:

        if st.button(
            "Cadastrar cliente",
            type="primary",
            width="stretch",
            key="btn_modal_salvar_cliente"
        ):

            if not nome.strip():
                st.error("Informe o nome do cliente.")
                return

            if not cep.strip():
                st.error("Informe o CEP do cliente.")
                return

            dados_cep = buscar_dados_por_cep(cep)

            if not dados_cep:
                st.error("CEP inválido ou não encontrado.")
                return

            endereco = dados_cep["endereco"]
            cidade = dados_cep["cidade"]
            uf = dados_cep["uf"]

            lat, lng = buscar_coordenadas(
                endereco,
                cidade,
                uf
            )

            if lat is None or lng is None:
                st.error("Não foi possível localizar o endereço.")
                return

            cor = obter_cor_por_etapa(etapa)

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

            st.success("Cliente cadastrado com sucesso!")

            limpar_parametro_modal()

            st.rerun()

    with col_cancelar:

        if st.button(
            "Cancelar",
            width="stretch",
            key="btn_modal_cancelar_cliente"
        ):

            limpar_parametro_modal()

            st.rerun()


# =========================================
# SIDEBAR - FILTROS
# =========================================

st.sidebar.subheader("Filtros")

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

etapa_filtro = st.sidebar.selectbox(
    "Status / Etapa",
    ["Todos"] + ETAPAS_CLIENTE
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

if etapa_filtro != "Todos":

    df = df[
        df["etapa"] == etapa_filtro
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

    st.metric(
        "Clientes",
        len(df)
    )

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

        cliente_id = int(cliente["id"])

        cor_pin = obter_cor_por_etapa(
            cliente["etapa"]
        )

        resumo_atividades = obter_resumo_atividades(
            cliente_id,
            cliente["etapa"]
        )

        popup = f"""
        <b>{cliente['nome']}</b><br>
        Segmento: {cliente['segmento']}<br>
        Etapa: {cliente['etapa']}<br>
        Próxima atividade: {resumo_atividades['proxima_atividade']}<br>
        Progresso: {resumo_atividades['progresso_pct']}<br>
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
                color=cor_pin,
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
# PAINEL DO CLIENTE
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

        cliente_info_df = df[
            df["id"] == cliente_clicado_id
        ]

        if cliente_info_df.empty:

            st.warning("Cliente não encontrado no filtro atual.")

        else:

            cliente_info = cliente_info_df.iloc[0]

            resumo_atividades = obter_resumo_atividades(
                int(cliente_info["id"]),
                cliente_info["etapa"]
            )

            st.subheader(cliente_info["nome"])

            st.write(f"**Cidade:** {limpar_texto(cliente_info['cidade'])}")

            st.write(f"**Telefone:** {limpar_texto(cliente_info['telefone'])}")

            st.write(f"**Email:** {limpar_texto(cliente_info['email'])}")

            st.write(f"**Valor:** R$ {cliente_info['valor']}")

            st.write(f"**Etapa atual:** {cliente_info['etapa']}")

            st.write(
                f"**Cor do pin:** {obter_cor_por_etapa(cliente_info['etapa'])}"
            )

            oportunidade_cliente = obter_oportunidade(
                cliente_info["segmento"],
                mercado_df
            )

            st.write(f"**Oportunidade:** {oportunidade_cliente}")

            st.markdown("---")

            st.markdown("### Próximo passo")

            if resumo_atividades["proxima_etapa"]:

                st.write(
                    f"**Próxima etapa do Kanban:** {resumo_atividades['proxima_etapa']}"
                )

            else:

                st.write("**Próxima etapa do Kanban:** -")

            st.write(
                f"**Próxima atividade:** {resumo_atividades['proxima_atividade']}"
            )

            st.progress(
                resumo_atividades["progresso"],
                text=f"{resumo_atividades['progresso_pct']} concluído"
            )

            st.caption(
                f"{resumo_atividades['concluidos']} de {resumo_atividades['total']} atividades concluídas"
            )

            st.markdown("---")

            link_maps = gerar_link_google_maps(
                cliente_info
            )

            if link_maps:

                st.link_button(
                    "Abrir endereço no Google Maps",
                    link_maps,
                    width="stretch"
                )

            else:

                st.warning(
                    "Endereço não disponível para abrir no Google Maps."
                )

            if st.button(
                "Abrir cliente na Agenda",
                width="stretch"
            ):

                st.session_state.cliente_agenda_id = int(
                    cliente_info["id"]
                )

                st.switch_page("pages/agenda.py")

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
                    value=limpar_texto(cliente_info["telefone"])
                )

                email_edit = st.text_input(
                    "Email",
                    value=limpar_texto(cliente_info["email"])
                )

                valor_edit = st.number_input(
                    "Valor",
                    value=float(cliente_info["valor"])
                )

                etapa_atual = cliente_info["etapa"]

                if etapa_atual not in ETAPAS_CLIENTE:
                    etapa_atual = "Frio"

                etapa_edit = st.selectbox(
                    "Etapa",
                    ETAPAS_CLIENTE,
                    index=ETAPAS_CLIENTE.index(etapa_atual)
                )

                salvar_col, cancelar_col = st.columns(2)

                with salvar_col:

                    if st.button(
                        "Salvar",
                        width="stretch"
                    ):

                        cor_edit = obter_cor_por_etapa(
                            etapa_edit
                        )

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
    # TABELA: PRÓXIMOS DO PRÓXIMO PASSO
    # =========================================

    st.markdown("---")

    st.markdown("""
    <div style="font-size:12px; text-transform:uppercase; letter-spacing:1px; color:#94A3B8; margin-bottom:8px;">
        Próximos do próximo passo
    </div>
    """, unsafe_allow_html=True)

    _df_todos = buscar_clientes()

    _progresso_df = buscar_progresso_todos(
        _df_todos
    )

    if _progresso_df.empty:

        st.info("Sem dados de checklist.")

    else:

        _progresso_df = _progresso_df.sort_values(
            "progresso",
            ascending=False
        )

        _progresso_df["proxima_etapa"] = _progresso_df["etapa_atual"].map(
            {
                "Frio": "Morno",
                "Morno": "Quente",
                "Quente": "Ganhou",
            }
        )

        _progresso_df["progresso_pct"] = (
            _progresso_df["progresso"] * 100
        ).round(0).astype(int).astype(str) + "%"

        st.dataframe(
            _progresso_df[
                [
                    "nome",
                    "etapa_atual",
                    "proxima_etapa",
                    "progresso_pct"
                ]
            ].rename(columns={
                "nome": "Cliente",
                "etapa_atual": "Etapa",
                "proxima_etapa": "Próxima",
                "progresso_pct": "Conclusão",
            }),
            use_container_width=True,
            hide_index=True,
        )


# =========================================
# TABELA
# =========================================

st.markdown("---")

tabela = df.copy()

tabela["oportunidade"] = tabela["segmento"].apply(
    lambda x: obter_oportunidade(
        x,
        mercado_df
    )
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


# =========================================
# BOTÃO FLUTUANTE FIXO - NOVO CLIENTE
# =========================================

if st.button(
    "+",
    key="btn_fab_novo_cliente",
    help="Cadastrar novo cliente"
):

    st.query_params["novo_cliente"] = "1"

    st.rerun()


# =========================================
# ABRIR MODAL DE CADASTRO
# =========================================

if st.query_params.get("novo_cliente") == "1":

    modal_cadastro_cliente(
        mercado_df
    )