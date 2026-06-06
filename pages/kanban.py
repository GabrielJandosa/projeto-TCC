import streamlit as st
import pandas as pd
from sqlalchemy import text

from database import engine
from services.cliente import (
    buscar_clientes,
    atualizar_cliente,
    atualizar_etapa_cliente
)
from services.checklist_service import (
    criar_tabela_checklist,
    buscar_checklist,
    toggle_checklist,
    calcular_progresso,
    CHECKLIST_ETAPAS,
)
from assets.styles import aplicar_css


st.set_page_config(
    page_title="Kanban Comercial",
    layout="wide"
)


# =========================================
# CSS
# =========================================

aplicar_css()


# =========================================
# INIT
# =========================================

criar_tabela_checklist()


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
# MODAL DO CLIENTE
# =========================================

@st.dialog("Detalhes do Cliente", width="large")
def modal_cliente(cliente_id, df, etapas_funil):
    cliente_df = df[df["id"] == cliente_id]

    if cliente_df.empty:
        st.warning("Cliente não encontrado.")
        return

    cliente = cliente_df.iloc[0]
    etapa = cliente["etapa"]

    tab_info, tab_checklist, tab_editar, tab_historico = st.tabs([
        "Informações", "Checklist", "Editar", "Histórico"
    ])

    # --- Informações ---
    with tab_info:
        col_a, col_b = st.columns(2)
        with col_a:
            st.markdown(f"**Nome:** {cliente['nome']}")
            st.markdown(f"**Cidade:** {cliente['cidade']}")
            st.markdown(f"**Etapa:** {etapa}")
            st.markdown(f"**Status:** {cliente['status']}")
        with col_b:
            st.markdown(f"**Valor:** {formatar_valor(cliente['valor'])}")
            st.markdown(f"**Telefone:** {cliente['telefone'] if pd.notna(cliente['telefone']) else '-'}")
            st.markdown(f"**Email:** {cliente['email'] if pd.notna(cliente['email']) else '-'}")

        if etapa in CHECKLIST_ETAPAS:
            progresso = calcular_progresso(cliente_id, etapa)
            st.markdown("---")
            st.markdown(f"**Progresso da etapa {etapa}:** {int(progresso * 100)}%")
            st.progress(progresso)

    # --- Checklist ---
    with tab_checklist:
        if etapa not in CHECKLIST_ETAPAS:
            st.info(f"Não há checklist definido para a etapa **{etapa}**.")
        else:
            st.markdown(f"#### Atividades — Cliente {etapa}")
            checklist = buscar_checklist(cliente_id, etapa)

            for item in checklist:
                novo_valor = st.checkbox(
                    item["texto"],
                    value=item["concluido"],
                    key=f"check_modal_{cliente_id}_{item['index']}"
                )
                if novo_valor != item["concluido"]:
                    toggle_checklist(cliente_id, etapa, item["index"], novo_valor)
                    st.rerun()

            concluidos = sum(1 for i in checklist if i["concluido"])
            total = len(checklist)
            st.markdown("---")
            st.progress(concluidos / total if total else 0)
            st.caption(f"{concluidos} de {total} atividades concluídas")

    # --- Editar ---
    with tab_editar:
        telefone_edit = st.text_input(
            "Telefone",
            value=cliente["telefone"] if pd.notna(cliente["telefone"]) else "",
            key=f"tel_modal_{cliente_id}"
        )
        email_edit = st.text_input(
            "Email",
            value=cliente["email"] if pd.notna(cliente["email"]) else "",
            key=f"email_modal_{cliente_id}"
        )
        valor_edit = st.text_input(
            "Valor",
            value=str(cliente["valor"]),
            key=f"valor_modal_{cliente_id}"
        )
        etapa_edit = st.selectbox(
            "Etapa",
            etapas_funil,
            index=etapas_funil.index(etapa) if etapa in etapas_funil else 0,
            key=f"etapa_modal_{cliente_id}"
        )
        cor_edit = st.selectbox(
            "Cor do marcador",
            ["blue", "green", "red", "orange", "purple"],
            index=["blue", "green", "red", "orange", "purple"].index(cliente["cor"])
            if cliente["cor"] in ["blue", "green", "red", "orange", "purple"] else 0,
            key=f"cor_modal_{cliente_id}"
        )

        observacoes_atual = ""
        if "observacoes" in cliente.index and pd.notna(cliente["observacoes"]):
            observacoes_atual = cliente["observacoes"]

        observacoes_edit = st.text_area(
            "Notas",
            value=observacoes_atual,
            height=120,
            key=f"obs_modal_{cliente_id}"
        )

        if st.button("Salvar alterações", type="primary", width="stretch", key=f"salvar_modal_{cliente_id}"):
            valor_convertido = converter_valor(valor_edit)

            registrar_historico(cliente_id, "telefone", cliente["telefone"], telefone_edit)
            registrar_historico(cliente_id, "email", cliente["email"], email_edit)
            registrar_historico(cliente_id, "valor", cliente["valor"], valor_convertido)
            registrar_historico(cliente_id, "etapa", etapa, etapa_edit)
            registrar_historico(cliente_id, "cor", cliente["cor"], cor_edit)

            atualizar_cliente_com_notas(
                cliente_id=int(cliente_id),
                telefone=telefone_edit,
                email=email_edit,
                valor=valor_convertido,
                etapa=etapa_edit,
                cor=cor_edit,
                observacoes=observacoes_edit
            )

            atualizar_etapa_cliente(int(cliente_id), etapa_edit)
            st.success("Salvo!")
            st.rerun()

    # --- Histórico ---
    with tab_historico:
        historico_df = buscar_historico_cliente(cliente_id)

        if historico_df.empty:
            st.info("Nenhuma alteração registrada.")
        else:
            st.dataframe(historico_df, width="stretch")


# =========================================
# SESSION
# =========================================

if "cliente_selecionado_kanban" not in st.session_state:
    st.session_state.cliente_selecionado_kanban = None

if "abrir_modal_kanban" not in st.session_state:
    st.session_state.abrir_modal_kanban = None


# =========================================
# DADOS
# =========================================

df = buscar_clientes()

etapas_funil = ["Frio", "Morno", "Quente", "Ganhou", "Perdeu"]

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

                # Barra de progresso do checklist
                if etapa in CHECKLIST_ETAPAS:
                    progresso = calcular_progresso(cliente_id, etapa)
                    st.progress(progresso, text=f"{int(progresso * 100)}%")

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
                        st.session_state.abrir_modal_kanban = cliente_id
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
# ABRIR MODAL
# =========================================

if st.session_state.abrir_modal_kanban is not None:
    modal_cliente(st.session_state.abrir_modal_kanban, df, etapas_funil)
    st.session_state.abrir_modal_kanban = None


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
