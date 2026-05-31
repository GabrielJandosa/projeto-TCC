import streamlit as st
import pandas as pd
from datetime import date, time
from streamlit_calendar import calendar

from services.agenda_service import (
    buscar_atividades,
    cadastrar_atividade,
    concluir_atividade,
    atualizar_atividade,
    deletar_atividade
)

from services.cliente import buscar_clientes


st.set_page_config(
    page_title="Agenda Inteligente",
    layout="wide"
)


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

.stButton > button {
    background: #2563EB;
    color: white;
    border-radius: 12px;
    border: none;
    height: 42px;
    font-weight: 600;
}

.stButton > button:hover {
    background: #1D4ED8;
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

.agenda-card {
    background: #172033;
    border-radius: 18px;
    padding: 18px;
    border: 1px solid rgba(255,255,255,0.06);
    margin-bottom: 14px;
}

.section-title {
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #94A3B8;
    margin-bottom: 10px;
}

#MainMenu {
    visibility: hidden;
}

footer {
    visibility: hidden;
}

</style>
""", unsafe_allow_html=True)


st.title("Agenda Inteligente")
st.caption("Calendário operacional com tarefas, acompanhamento comercial e sugestões automáticas do CRM.")


atividades_df = buscar_atividades()
clientes_df = buscar_clientes()


if "data_selecionada" not in st.session_state:
    st.session_state.data_selecionada = date.today().isoformat()

if "atividade_selecionada_id" not in st.session_state:
    st.session_state.atividade_selecionada_id = None


# =========================================
# EVENTOS DO CALENDÁRIO
# =========================================

eventos = []

for _, row in atividades_df.iterrows():

    cor = "#2563EB"

    if row["status"] == "Concluída":
        cor = "#16A34A"

    elif row["prioridade"] == "Alta":
        cor = "#DC2626"

    elif row["prioridade"] == "Média":
        cor = "#F59E0B"

    eventos.append({
        "id": str(row["id"]),
        "title": row["titulo"],
        "start": str(row["data_atividade"]),
        "backgroundColor": cor,
        "borderColor": cor
    })


calendar_options = {
    "initialView": "dayGridMonth",
    "locale": "pt-br",
    "height": 720,
    "headerToolbar": {
        "left": "prev,next today",
        "center": "title",
        "right": "dayGridMonth,timeGridWeek,listWeek"
    },
    "buttonText": {
        "today": "Hoje",
        "month": "Mês",
        "week": "Semana",
        "list": "Lista"
    },
    "selectable": True
}


# =========================================
# LAYOUT
# =========================================

cal_col, panel_col = st.columns([3, 1.2])


with cal_col:

    st.markdown('<div class="section-title">Calendário</div>', unsafe_allow_html=True)

    calendario_state = calendar(
        events=eventos,
        options=calendar_options,
        key="agenda_calendar"
    )

if calendario_state:

    date_click = calendario_state.get("dateClick")

    if date_click:
        if isinstance(date_click, dict):
            st.session_state.data_selecionada = (
                date_click.get("dateStr")
                or date_click.get("date")
                or st.session_state.data_selecionada
            )
        elif isinstance(date_click, str):
            st.session_state.data_selecionada = date_click

    event_click = calendario_state.get("eventClick")

    if event_click and isinstance(event_click, dict):
        event = event_click.get("event", {})

        if event.get("id"):
            st.session_state.atividade_selecionada_id = int(event["id"])


with panel_col:

    st.markdown('<div class="section-title">Painel da Agenda</div>', unsafe_allow_html=True)

    data_selecionada = st.session_state.data_selecionada

    st.markdown(f"""
    <div class="agenda-card">
        <b>Data selecionada</b><br>
        <span style="font-size: 22px;">{data_selecionada}</span>
    </div>
    """, unsafe_allow_html=True)

    atividades_do_dia = atividades_df[
        atividades_df["data_atividade"].astype(str) == data_selecionada
    ]

    st.markdown("### Atividades do dia")

    if atividades_do_dia.empty:
        st.info("Nenhuma atividade agendada para esta data.")
    else:
        for _, atividade in atividades_do_dia.iterrows():

            st.markdown(f"""
            <div class="agenda-card">
                <b>{atividade["titulo"]}</b><br>
                Cliente: {atividade["cliente_nome"] if pd.notna(atividade["cliente_nome"]) else "-"}<br>
                Status: {atividade["status"]}<br>
                Prioridade: {atividade["prioridade"]}
            </div>
            """, unsafe_allow_html=True)

            col_a, col_b = st.columns(2)

            with col_a:
                if st.button(
                    "Concluir",
                    key=f"concluir_{atividade['id']}",
                    width="stretch"
                ):
                    concluir_atividade(int(atividade["id"]))
                    st.rerun()

            with col_b:
                if st.button(
                    "Editar",
                    key=f"editar_{atividade['id']}",
                    width="stretch"
                ):
                    st.session_state.atividade_selecionada_id = int(atividade["id"])
                    st.rerun()


# =========================================
# CADASTRAR NOVA ATIVIDADE
# =========================================

st.markdown("---")

left_col, right_col = st.columns([1.2, 1])


with left_col:

    st.subheader("Nova atividade")

    with st.form("form_nova_atividade"):

        titulo = st.text_input("Título da atividade")

        descricao = st.text_area("Descrição")

        data_atividade = st.date_input(
            "Data",
            value=pd.to_datetime(st.session_state.data_selecionada).date()
        )

        hora = st.time_input(
            "Horário",
            value=time(9, 0)
        )

        prioridade = st.selectbox(
            "Prioridade",
            ["Baixa", "Normal", "Média", "Alta"]
        )

        tipo = st.selectbox(
            "Tipo",
            [
                "Ligação",
                "Visita",
                "Follow-up",
                "Proposta",
                "Pós-venda",
                "Reativação"
            ]
        )

        clientes_opcoes = {
            f"{row['id']} - {row['nome']}": int(row["id"])
            for _, row in clientes_df.iterrows()
        }

        cliente_label = st.selectbox(
            "Cliente",
            list(clientes_opcoes.keys())
        )

        salvar = st.form_submit_button(
            "Agendar atividade",
            width="stretch"
        )

        if salvar:

            cadastrar_atividade(
                titulo=titulo,
                descricao=descricao,
                data_atividade=data_atividade,
                hora=hora,
                prioridade=prioridade,
                tipo=tipo,
                cliente_id=clientes_opcoes[cliente_label],
                responsavel_id=1
            )

            st.success("Atividade cadastrada.")
            st.rerun()


# =========================================
# EDITAR ATIVIDADE
# =========================================

with right_col:

    st.subheader("Editar atividade")

    atividade_id = st.session_state.atividade_selecionada_id

    if atividade_id is None:
        st.info("Clique em uma atividade no calendário ou no botão editar.")
    else:
        atividade_df = atividades_df[
            atividades_df["id"] == atividade_id
        ]

        if atividade_df.empty:
            st.warning("Atividade não encontrada.")
        else:
            atividade = atividade_df.iloc[0]

            with st.form("form_editar_atividade"):

                titulo_edit = st.text_input(
                    "Título",
                    value=atividade["titulo"]
                )

                descricao_edit = st.text_area(
                    "Descrição",
                    value=atividade["descricao"] if pd.notna(atividade["descricao"]) else ""
                )

                data_edit = st.date_input(
                    "Data",
                    value=pd.to_datetime(atividade["data_atividade"]).date()
                )

                hora_edit = st.time_input(
                    "Horário",
                    value=atividade["hora"] if pd.notna(atividade["hora"]) else time(9, 0)
                )

                prioridade_edit = st.selectbox(
                    "Prioridade",
                    ["Baixa", "Normal", "Média", "Alta"],
                    index=["Baixa", "Normal", "Média", "Alta"].index(atividade["prioridade"])
                    if atividade["prioridade"] in ["Baixa", "Normal", "Média", "Alta"] else 1
                )

                tipo_edit = st.selectbox(
                    "Tipo",
                    [
                        "Ligação",
                        "Visita",
                        "Follow-up",
                        "Proposta",
                        "Pós-venda",
                        "Reativação"
                    ],
                    index=[
                        "Ligação",
                        "Visita",
                        "Follow-up",
                        "Proposta",
                        "Pós-venda",
                        "Reativação"
                    ].index(atividade["tipo"])
                    if atividade["tipo"] in [
                        "Ligação",
                        "Visita",
                        "Follow-up",
                        "Proposta",
                        "Pós-venda",
                        "Reativação"
                    ] else 0
                )

                status_edit = st.selectbox(
                    "Status",
                    ["Pendente", "Concluída"],
                    index=["Pendente", "Concluída"].index(atividade["status"])
                    if atividade["status"] in ["Pendente", "Concluída"] else 0
                )

                col_save, col_del = st.columns(2)

                with col_save:
                    salvar_edit = st.form_submit_button(
                        "Salvar",
                        width="stretch"
                    )

                with col_del:
                    deletar_edit = st.form_submit_button(
                        "Excluir",
                        width="stretch"
                    )

                if salvar_edit:

                    atualizar_atividade(
                        atividade_id=int(atividade["id"]),
                        titulo=titulo_edit,
                        descricao=descricao_edit,
                        data_atividade=data_edit,
                        hora=hora_edit,
                        prioridade=prioridade_edit,
                        tipo=tipo_edit,
                        status=status_edit
                    )

                    st.session_state.atividade_selecionada_id = None
                    st.success("Atividade atualizada.")
                    st.rerun()

                if deletar_edit:

                    deletar_atividade(int(atividade["id"]))
                    st.session_state.atividade_selecionada_id = None
                    st.success("Atividade excluída.")
                    st.rerun()


# =========================================
# SUGESTÕES AUTOMÁTICAS DO CRM
# =========================================

st.markdown("---")
st.subheader("Sugestões automáticas do CRM")

sugestoes = []

for _, cliente in clientes_df.iterrows():

    etapa = cliente["etapa"]

    if etapa == "Frio":
        sugestoes.append({
            "cliente": cliente["nome"],
            "acao": "Realizar primeiro contato comercial",
            "motivo": "Cliente em etapa fria"
        })

    elif etapa == "Quente":
        sugestoes.append({
            "cliente": cliente["nome"],
            "acao": "Agendar follow-up de proposta",
            "motivo": "Cliente em negociação"
        })

    elif etapa == "Ganhou":
        sugestoes.append({
            "cliente": cliente["nome"],
            "acao": "Agendar contato de pós-venda",
            "motivo": "Cliente ativo"
        })

    elif etapa == "Perdeu":
        sugestoes.append({
            "cliente": cliente["nome"],
            "acao": "Tentar reativação futura",
            "motivo": "Cliente perdido"
        })


if len(sugestoes) == 0:
    st.info("Nenhuma sugestão disponível.")
else:
    sugestoes_df = pd.DataFrame(sugestoes)
    st.dataframe(sugestoes_df, width="stretch")