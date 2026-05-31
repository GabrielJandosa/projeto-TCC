import streamlit as st
import pandas as pd
from sqlalchemy import text

from database import engine
from services.cliente import (
    buscar_clientes,
    atualizar_cliente,
    atualizar_etapa_cliente
)


st.set_page_config(
    page_title="Kanban Comercial",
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

div[data-testid="metric-container"] {
    background: #172033;
    border-radius: 18px;
    padding: 18px;
    border: 1px solid rgba(255,255,255,0.06);
}

div[data-testid="stVerticalBlockBorderWrapper"] {
    background: #F8FAFC;
    border-radius: 16px;
    border: 1px solid #E5E7EB;
    box-shadow: 0 8px 20px rgba(0,0,0,0.18);
}

div[data-testid="stVerticalBlockBorderWrapper"] p,
div[data-testid="stVerticalBlockBorderWrapper"] span {
    color: #111827 !important;
}

.stButton > button {
    color: white;
    border-radius: 12px;
    border: none;
    height: 38px;
    font-weight: 700;
    white-space: nowrap !important;
}

.stButton > button:hover {
    opacity: 0.92;
}

.stButton > button:disabled {
    background: #111827 !important;
    color: white !important;
    opacity: 1 !important;
    border: 1px solid rgba(255,255,255,0.08) !important;
    border-radius: 16px !important;
    min-height: 58px !important;
    font-weight: 700 !important;
}

button[kind="primary"] {
    background: #2563EB !important;
    color: white !important;
}

.stTextInput > div > div > input,
.stTextArea textarea {
    background-color: #111827 !important;
    color: white !important;
    border-radius: 12px !important;
    border: 1px solid rgba(255,255,255,0.12) !important;
}

.stSelectbox > div > div {
    background-color: #111827 !important;
    border-radius: 12px !important;
    border: 1px solid rgba(255,255,255,0.12) !important;
}

.stSelectbox * {
    color: white !important;
}

[data-testid="stDataFrame"] {
    border-radius: 18px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.06);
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
# FUNÇÕES AUXILIARES
# =========================================

def formatar_valor(valor):
    try:
        return f"R$ {float(valor):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    except Exception:
        return "R$ 0,00"


def converter_valor(valor_texto):
    try:
        valor = (
            str(valor_texto)
            .replace("R$", "")
            .replace(".", "")
            .replace(",", ".")
            .strip()
        )
        return float(valor)
    except Exception:
        return 0.0


def mover_etapa(etapa_atual, direcao):
    etapas = ["Frio", "Morno", "Quente", "Ganhou", "Perdeu"]

    if etapa_atual not in etapas:
        return etapa_atual

    indice = etapas.index(etapa_atual)

    if direcao == "esquerda" and indice > 0:
        return etapas[indice - 1]

    if direcao == "direita" and indice < len(etapas) - 1:
        return etapas[indice + 1]

    return etapa_atual


def registrar_historico(cliente_id, campo, valor_antigo, valor_novo, usuario_id=1):
    if str(valor_antigo) == str(valor_novo):
        return

    try:
        query = text("""
            INSERT INTO historico_cliente (
                cliente_id,
                campo_alterado,
                valor_antigo,
                valor_novo,
                usuario_id
            )
            VALUES (
                :cliente_id,
                :campo_alterado,
                :valor_antigo,
                :valor_novo,
                :usuario_id
            )
        """)

        with engine.begin() as conn:
            conn.execute(query, {
                "cliente_id": int(cliente_id),
                "campo_alterado": campo,
                "valor_antigo": str(valor_antigo),
                "valor_novo": str(valor_novo),
                "usuario_id": int(usuario_id)
            })

    except Exception:
        pass


def buscar_historico_cliente(cliente_id):
    try:
        query = """
            SELECT
                campo_alterado,
                valor_antigo,
                valor_novo,
                created_at
            FROM historico_cliente
            WHERE cliente_id = %(cliente_id)s
            ORDER BY created_at DESC
        """

        return pd.read_sql(
            query,
            engine,
            params={"cliente_id": int(cliente_id)}
        )

    except Exception:
        return pd.DataFrame()


def atualizar_cliente_com_notas(
    cliente_id,
    telefone,
    email,
    valor,
    etapa,
    cor,
    observacoes
):
    try:
        atualizar_cliente(
            cliente_id=int(cliente_id),
            telefone=telefone,
            email=email,
            valor=valor,
            etapa=etapa,
            cor=cor,
            observacoes=observacoes
        )

    except TypeError:
        atualizar_cliente(
            cliente_id=int(cliente_id),
            telefone=telefone,
            email=email,
            valor=valor,
            etapa=etapa,
            cor=cor
        )

        try:
            query = text("""
                UPDATE clientes
                SET observacoes = :observacoes
                WHERE id = :id
            """)

            with engine.begin() as conn:
                conn.execute(query, {
                    "id": int(cliente_id),
                    "observacoes": observacoes
                })

        except Exception:
            pass


# =========================================
# SESSION
# =========================================

if "cliente_selecionado_kanban" not in st.session_state:
    st.session_state.cliente_selecionado_kanban = None


# =========================================
# DADOS
# =========================================

df = buscar_clientes()

etapas_funil = [
    "Frio",
    "Morno",
    "Quente",
    "Ganhou",
    "Perdeu"
]

icones_colunas = {
    "Frio": ":material/ac_unit:",
    "Morno": ":material/wb_sunny:",
    "Quente": ":material/local_fire_department:",
    "Ganhou": ":material/check_circle:",
    "Perdeu": ":material/cancel:"
}


# =========================================
# HEADER
# =========================================

st.title("Kanban Comercial")
st.caption("Funil de vendas integrado aos clientes cadastrados no mapa operacional.")


# =========================================
# KPIS
# =========================================

total_clientes = len(df)
valor_total = df["valor"].sum() if not df.empty else 0
ganhos = len(df[df["etapa"] == "Ganhou"]) if not df.empty else 0
perdidos = len(df[df["etapa"] == "Perdeu"]) if not df.empty else 0

m1, m2, m3, m4 = st.columns(4)

with m1:
    st.metric("Clientes no Funil", total_clientes)

with m2:
    st.metric("Valor Total", formatar_valor(valor_total))

with m3:
    st.metric("Ganhos", ganhos)

with m4:
    st.metric("Perdidos", perdidos)


st.markdown("---")


# =========================================
# KANBAN
# =========================================

cols = st.columns(len(etapas_funil))

for index, etapa in enumerate(etapas_funil):

    with cols[index]:

        clientes_etapa = df[df["etapa"] == etapa]

        st.button(
            f"{etapa} ({len(clientes_etapa)})",
            icon=icones_colunas.get(etapa),
            disabled=True,
            width="stretch",
            key=f"titulo_{etapa}"
        )

        if clientes_etapa.empty:
            st.info("Sem clientes.")

        for _, cliente in clientes_etapa.iterrows():

            cliente_id = int(cliente["id"])

            with st.container(border=True):
                st.markdown(f"**{cliente['nome']}**")
                st.caption(formatar_valor(cliente["valor"]))
                st.caption(str(cliente["status"]))

                acao_col1, acao_col2, acao_col3 = st.columns([1, 1.6, 1])

                with acao_col1:
                    if etapa != "Frio":
                        if st.button(
                            "←",
                            key=f"voltar_{cliente_id}",
                            width="stretch"
                        ):
                            nova_etapa = mover_etapa(etapa, "esquerda")

                            registrar_historico(
                                cliente_id,
                                "etapa",
                                etapa,
                                nova_etapa
                            )

                            atualizar_etapa_cliente(
                                cliente_id,
                                nova_etapa
                            )

                            st.session_state.cliente_selecionado_kanban = cliente_id
                            st.rerun()

                with acao_col2:
                    if st.button(
                        "Ver",
                        key=f"abrir_{cliente_id}",
                        type="primary",
                        width="stretch"
                    ):
                        st.session_state.cliente_selecionado_kanban = cliente_id
                        st.rerun()

                with acao_col3:
                    if etapa != "Perdeu":
                        if st.button(
                            "→",
                            key=f"avancar_{cliente_id}",
                            width="stretch"
                        ):
                            nova_etapa = mover_etapa(etapa, "direita")

                            registrar_historico(
                                cliente_id,
                                "etapa",
                                etapa,
                                nova_etapa
                            )

                            atualizar_etapa_cliente(
                                cliente_id,
                                nova_etapa
                            )

                            st.session_state.cliente_selecionado_kanban = cliente_id
                            st.rerun()


# =========================================
# PAINEL DE DADOS
# =========================================

st.markdown("---")

st.subheader("Dados do Cliente")

clientes_opcoes = {
    f"{int(row['id'])} - {row['nome']}": int(row["id"])
    for _, row in df.iterrows()
}

if not clientes_opcoes:
    st.info("Nenhum cliente cadastrado.")
else:
    labels = list(clientes_opcoes.keys())

    index_padrao = 0

    if st.session_state.cliente_selecionado_kanban:
        for i, label in enumerate(labels):
            if clientes_opcoes[label] == st.session_state.cliente_selecionado_kanban:
                index_padrao = i
                break

    cliente_label = st.selectbox(
        "Selecionar cliente",
        labels,
        index=index_padrao
    )

    cliente_id = clientes_opcoes[cliente_label]
    st.session_state.cliente_selecionado_kanban = cliente_id

    cliente_df = df[df["id"] == cliente_id]

    if cliente_df.empty:
        st.warning("Cliente não encontrado.")
    else:
        cliente = cliente_df.iloc[0]

        info_col, edit_col, hist_col = st.columns([1, 1.3, 1.2])

        with info_col:
            with st.container(border=True):
                st.markdown("#### Informações")
                st.write(f"**Nome:** {cliente['nome']}")
                st.write(f"**Cidade:** {cliente['cidade']}")
                st.write(f"**Etapa:** {cliente['etapa']}")
                st.write(f"**Status:** {cliente['status']}")
                st.write(f"**Valor:** {formatar_valor(cliente['valor'])}")

        with edit_col:
            st.markdown("#### Editar")

            telefone_edit = st.text_input(
                "Telefone",
                value=cliente["telefone"] if pd.notna(cliente["telefone"]) else ""
            )

            email_edit = st.text_input(
                "Email",
                value=cliente["email"] if pd.notna(cliente["email"]) else ""
            )

            valor_edit = st.text_input(
                "Valor",
                value=str(cliente["valor"])
            )

            etapa_edit = st.selectbox(
                "Etapa",
                etapas_funil,
                index=etapas_funil.index(cliente["etapa"])
                if cliente["etapa"] in etapas_funil else 0
            )

            cor_edit = st.selectbox(
                "Cor do marcador no mapa",
                ["blue", "green", "red", "orange", "purple"],
                index=["blue", "green", "red", "orange", "purple"].index(cliente["cor"])
                if cliente["cor"] in ["blue", "green", "red", "orange", "purple"] else 0
            )

            observacoes_atual = ""

            if "observacoes" in cliente.index and pd.notna(cliente["observacoes"]):
                observacoes_atual = cliente["observacoes"]

            observacoes_edit = st.text_area(
                "Notas",
                value=observacoes_atual,
                height=160,
                placeholder="Digite aqui observações, próximos passos ou informações relevantes sobre este cliente."
            )

            if st.button(
                "Salvar alterações",
                type="primary",
                width="stretch"
            ):
                valor_convertido = converter_valor(valor_edit)

                registrar_historico(cliente_id, "telefone", cliente["telefone"], telefone_edit)
                registrar_historico(cliente_id, "email", cliente["email"], email_edit)
                registrar_historico(cliente_id, "valor", cliente["valor"], valor_convertido)
                registrar_historico(cliente_id, "etapa", cliente["etapa"], etapa_edit)
                registrar_historico(cliente_id, "cor", cliente["cor"], cor_edit)

                if "observacoes" in cliente.index:
                    registrar_historico(
                        cliente_id,
                        "observacoes",
                        observacoes_atual,
                        observacoes_edit
                    )

                atualizar_cliente_com_notas(
                    cliente_id=int(cliente_id),
                    telefone=telefone_edit,
                    email=email_edit,
                    valor=valor_convertido,
                    etapa=etapa_edit,
                    cor=cor_edit,
                    observacoes=observacoes_edit
                )

                atualizar_etapa_cliente(
                    int(cliente_id),
                    etapa_edit
                )

                st.success("Cliente atualizado.")
                st.rerun()

        with hist_col:
            st.markdown("#### Histórico")

            historico_df = buscar_historico_cliente(cliente_id)

            if historico_df.empty:
                st.info("Nenhuma alteração registrada.")
            else:
                st.dataframe(
                    historico_df,
                    width="stretch"
                )


# =========================================
# TABELA DE APOIO
# =========================================

st.markdown("---")

st.subheader("Clientes do Funil")

if not df.empty:
    st.dataframe(
        df[
            [
                "id",
                "nome",
                "cidade",
                "valor",
                "etapa",
                "status"
            ]
        ],
        width="stretch"
    )
else:
    st.info("Nenhum cliente encontrado.")