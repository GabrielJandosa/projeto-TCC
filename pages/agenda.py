import streamlit as st
import pandas as pd
import random
from datetime import date, time, timedelta
from streamlit_calendar import calendar

from services.agenda_service import (
    buscar_atividades,
    cadastrar_atividade,
    concluir_atividade,
    atualizar_atividade,
    deletar_atividade
)

from services.cliente import buscar_clientes

from services.checklist_service import (
    criar_tabela_checklist,
    buscar_checklist,
    calcular_progresso,
    CHECKLIST_ETAPAS,
)

from assets.styles import aplicar_css


# =========================================
# CONFIG
# =========================================

st.set_page_config(
    page_title="Agenda Inteligente",
    layout="wide"
)

aplicar_css()


# =========================================
# INIT
# =========================================

criar_tabela_checklist()


# =========================================
# CONSTANTES
# =========================================

TIPOS = [
    "Ligação",
    "Visita",
    "Follow-up",
    "Proposta",
    "Pós-venda",
    "Reativação"
]

PRIORIDADES = [
    "Baixa",
    "Normal",
    "Média",
    "Alta"
]

STATUS_LIST = [
    "Pendente",
    "Concluída"
]

ETAPAS_CLIENTE = [
    "Frio",
    "Morno",
    "Quente",
    "Ganhou",
    "Perdeu"
]

COR_PRIORIDADE = {
    "Alta": "#FB6B6B",
    "Média": "#F5B544",
    "Normal": "#4F7DFF",
    "Baixa": "#64748B",
}

COR_CONCLUIDA = "#10D9A0"

ICONE_TIPO = {
    "Ligação": "phone",
    "Visita": "location_on",
    "Follow-up": "autorenew",
    "Proposta": "description",
    "Pós-venda": "handshake",
    "Reativação": "bolt",
}

ICONE_TIPO_ST = {
    tipo: f":material/{nome}:"
    for tipo, nome in ICONE_TIPO.items()
}


# =========================================
# CSS - BOTÃO FLUTUANTE
# =========================================

st.markdown("""
<style>
/* Botão flutuante de nova atividade usando st.button */
.st-key-btn_fab_nova_atividade {
    position: fixed !important;
    right: 28px !important;
    bottom: 28px !important;
    z-index: 999999 !important;
}

.st-key-btn_fab_nova_atividade button {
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

.st-key-btn_fab_nova_atividade button:hover {
    background: #1D4ED8 !important;
    transform: scale(1.06);
}
</style>
""", unsafe_allow_html=True)


# =========================================
# HELPERS DE UI
# =========================================

def icon_html(nome, size=18, color="currentColor"):
    return (
        f'<span class="material-symbols-outlined" '
        f'style="font-size:{size}px; vertical-align:middle; color:{color};">{nome}</span>'
    )


def badge_prioridade(prioridade):

    classe = {
        "Alta": "badge-quente",
        "Média": "badge-morno",
        "Normal": "badge-frio",
        "Baixa": "badge-perdeu",
    }.get(prioridade, "badge-frio")

    return f'<span class="badge {classe}">{prioridade}</span>'


def badge_status(status):

    classe = "badge-ganhou" if status == "Concluída" else "badge-morno"

    return f'<span class="badge {classe}">{status}</span>'


def card_atividade_html(atividade):

    icone_nome = ICONE_TIPO.get(
        atividade["tipo"],
        "event"
    )

    icone = icon_html(
        icone_nome,
        size=18,
        color="var(--accent)"
    )

    cliente = (
        atividade["cliente_nome"]
        if pd.notna(atividade["cliente_nome"])
        else "Sem cliente"
    )

    hora = (
        str(atividade["hora"])[:5]
        if pd.notna(atividade.get("hora"))
        else "—"
    )

    return f"""
    <div class="agenda-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:8px;">
            <div style="font-weight:700; color:var(--text-1); font-size:13.5px; line-height:1.3; display:flex; align-items:center; gap:8px;">
                {icone}
                <span>{atividade['titulo']}</span>
            </div>
            <div style="color:var(--text-3); font-size:11px; font-weight:600; letter-spacing:0.4px; white-space:nowrap;">
                {hora}
            </div>
        </div>
        <div style="color:var(--text-3); font-size:12px; margin-bottom:10px; padding-left:26px;">
            {cliente}
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; padding-left:26px;">
            {badge_prioridade(atividade['prioridade'])}
            {badge_status(atividade['status'])}
        </div>
    </div>
    """


def limpar_texto(valor):

    if pd.isna(valor):
        return ""

    return str(valor)


# =========================================
# HELPERS DE ATIVIDADES / CHECKLIST
# =========================================

def obter_proxima_etapa(etapa_atual):

    fluxo = {
        "Frio": "Morno",
        "Morno": "Quente",
        "Quente": "Ganhou",
        "Ganhou": None,
        "Perdeu": None
    }

    return fluxo.get(etapa_atual)


def inferir_tipo_atividade(texto, etapa):

    texto_lower = str(texto).lower()

    if "ligação" in texto_lower or "ligar" in texto_lower or "contato" in texto_lower:
        return "Ligação"

    if "visita" in texto_lower:
        return "Visita"

    if "proposta" in texto_lower:
        return "Proposta"

    if "pós" in texto_lower or "pos" in texto_lower:
        return "Pós-venda"

    if "reativ" in texto_lower:
        return "Reativação"

    if etapa == "Frio":
        return "Ligação"

    if etapa == "Morno":
        return "Follow-up"

    if etapa == "Quente":
        return "Proposta"

    if etapa == "Ganhou":
        return "Pós-venda"

    if etapa == "Perdeu":
        return "Reativação"

    return "Follow-up"


def inferir_prioridade_por_etapa(etapa):

    if etapa == "Quente":
        return "Alta"

    if etapa == "Morno":
        return "Média"

    if etapa == "Frio":
        return "Normal"

    if etapa == "Ganhou":
        return "Normal"

    if etapa == "Perdeu":
        return "Baixa"

    return "Normal"


def obter_resumo_cliente_para_sugestao(cliente):

    cliente_id = int(cliente["id"])
    nome = limpar_texto(cliente["nome"])
    etapa = limpar_texto(cliente["etapa"])

    proxima_etapa = obter_proxima_etapa(etapa)

    if etapa not in CHECKLIST_ETAPAS:

        acao_padrao = {
            "Frio": "Realizar primeiro contato comercial",
            "Morno": "Aprofundar relacionamento com o cliente",
            "Quente": "Agendar follow-up da proposta",
            "Ganhou": "Agendar contato de pós-venda",
            "Perdeu": "Tentar reativação futura",
        }.get(etapa, "Realizar acompanhamento comercial")

        return {
            "cliente_id": cliente_id,
            "cliente_nome": nome,
            "etapa": etapa,
            "proxima_etapa": proxima_etapa,
            "proxima_atividade": acao_padrao,
            "progresso": 0,
            "progresso_pct": "0%",
            "concluidos": 0,
            "total": 0,
            "tipo": inferir_tipo_atividade(acao_padrao, etapa),
            "prioridade": inferir_prioridade_por_etapa(etapa),
        }

    try:

        checklist = buscar_checklist(
            cliente_id,
            etapa
        )

        total = len(checklist)

        if total == 0:

            acao = "Realizar acompanhamento comercial"

            return {
                "cliente_id": cliente_id,
                "cliente_nome": nome,
                "etapa": etapa,
                "proxima_etapa": proxima_etapa,
                "proxima_atividade": acao,
                "progresso": 0,
                "progresso_pct": "0%",
                "concluidos": 0,
                "total": 0,
                "tipo": inferir_tipo_atividade(acao, etapa),
                "prioridade": inferir_prioridade_por_etapa(etapa),
            }

        concluidos = sum(
            1 for item in checklist
            if item["concluido"]
        )

        pendentes = [
            item for item in checklist
            if not item["concluido"]
        ]

        progresso = concluidos / total

        if pendentes:
            proxima_atividade = pendentes[0]["texto"]
        else:
            if proxima_etapa:
                proxima_atividade = f"Cliente pronto para avançar para {proxima_etapa}"
            else:
                proxima_atividade = "Todas as atividades da etapa foram concluídas"

        return {
            "cliente_id": cliente_id,
            "cliente_nome": nome,
            "etapa": etapa,
            "proxima_etapa": proxima_etapa,
            "proxima_atividade": proxima_atividade,
            "progresso": progresso,
            "progresso_pct": f"{int(progresso * 100)}%",
            "concluidos": concluidos,
            "total": total,
            "tipo": inferir_tipo_atividade(proxima_atividade, etapa),
            "prioridade": inferir_prioridade_por_etapa(etapa),
        }

    except Exception:

        acao = "Realizar acompanhamento comercial"

        return {
            "cliente_id": cliente_id,
            "cliente_nome": nome,
            "etapa": etapa,
            "proxima_etapa": proxima_etapa,
            "proxima_atividade": acao,
            "progresso": 0,
            "progresso_pct": "0%",
            "concluidos": 0,
            "total": 0,
            "tipo": inferir_tipo_atividade(acao, etapa),
            "prioridade": inferir_prioridade_por_etapa(etapa),
        }


def gerar_sugestao_aleatoria(clientes_df):

    if clientes_df.empty:
        return None

    clientes_validos = clientes_df.copy()

    if "etapa" in clientes_validos.columns:
        clientes_validos = clientes_validos[
            clientes_validos["etapa"].notna()
        ]

    if clientes_validos.empty:
        return None

    cliente = clientes_validos.sample(
        n=1,
        random_state=random.randint(1, 999999)
    ).iloc[0]

    return obter_resumo_cliente_para_sugestao(cliente)


def montar_prefill_sugestao(sugestao):

    titulo = sugestao["proxima_atividade"]

    descricao = (
        f"Cliente sugerido automaticamente pelo Horizon CRM.\n\n"
        f"Cliente: {sugestao['cliente_nome']}\n"
        f"Etapa atual: {sugestao['etapa']}\n"
        f"Próxima etapa: {sugestao['proxima_etapa'] or '-'}\n"
        f"Progresso da etapa: {sugestao['progresso_pct']}\n"
        f"Atividades concluídas: {sugestao['concluidos']} de {sugestao['total']}\n\n"
        f"Próxima atividade sugerida: {sugestao['proxima_atividade']}"
    )

    return {
        "titulo": titulo,
        "descricao": descricao,
        "tipo": sugestao["tipo"],
        "prioridade": sugestao["prioridade"],
        "cliente_id": sugestao["cliente_id"],
        "data_atividade": pd.to_datetime(
            st.session_state.data_selecionada
        ).date(),
        "hora": time(9, 0)
    }


# =========================================
# MODAL DA ATIVIDADE EXISTENTE
# =========================================

@st.dialog("Atividade", width="large")
def modal_atividade(atividade_id, atividades_df):

    atividade_df = atividades_df[
        atividades_df["id"] == atividade_id
    ]

    if atividade_df.empty:
        st.warning("Atividade não encontrada.")
        return

    atividade = atividade_df.iloc[0]

    tab_ver, tab_editar = st.tabs(
        [
            "Detalhes",
            "Editar"
        ]
    )

    with tab_ver:

        icone_nome = ICONE_TIPO.get(
            atividade["tipo"],
            "event"
        )

        st.markdown(
            f"### {icon_html(icone_nome, size=22, color='var(--accent)')} {atividade['titulo']}",
            unsafe_allow_html=True
        )

        st.markdown(
            f"<div style='margin-bottom:16px;'>{badge_prioridade(atividade['prioridade'])} "
            f"{badge_status(atividade['status'])}</div>",
            unsafe_allow_html=True
        )

        col_a, col_b = st.columns(2)

        with col_a:
            st.markdown(
                f"**Cliente:** {atividade['cliente_nome'] if pd.notna(atividade['cliente_nome']) else '-'}"
            )

            st.markdown(f"**Tipo:** {atividade['tipo']}")

        with col_b:
            st.markdown(f"**Data:** {atividade['data_atividade']}")

            st.markdown(
                f"**Horário:** {atividade['hora'] if pd.notna(atividade['hora']) else '-'}"
            )

        if pd.notna(atividade.get("descricao")) and atividade["descricao"]:
            st.markdown("---")

            st.markdown("**Descrição**")

            st.markdown(
                f"<div style='color:var(--text-2); font-size:13px;'>{atividade['descricao']}</div>",
                unsafe_allow_html=True
            )

        st.markdown("---")

        if atividade["status"] != "Concluída":

            if st.button(
                "Marcar como Concluída",
                icon=":material/check_circle:",
                type="primary",
                width="stretch",
                key=f"concluir_modal_{atividade_id}"
            ):

                concluir_atividade(
                    int(atividade_id)
                )

                st.success("Atividade concluída!")

                st.rerun()

    with tab_editar:

        titulo_e = st.text_input(
            "Título",
            value=atividade["titulo"],
            key=f"tit_e_{atividade_id}"
        )

        descricao_e = st.text_area(
            "Descrição",
            value=atividade["descricao"] if pd.notna(atividade["descricao"]) else "",
            key=f"desc_e_{atividade_id}"
        )

        c1, c2 = st.columns(2)

        with c1:

            data_e = st.date_input(
                "Data",
                value=pd.to_datetime(
                    atividade["data_atividade"]
                ).date(),
                key=f"data_e_{atividade_id}"
            )

        with c2:

            hora_e = st.time_input(
                "Horário",
                value=atividade["hora"] if pd.notna(atividade["hora"]) else time(9, 0),
                key=f"hora_e_{atividade_id}"
            )

        c3, c4, c5 = st.columns(3)

        with c3:

            prioridade_e = st.selectbox(
                "Prioridade",
                PRIORIDADES,
                index=PRIORIDADES.index(atividade["prioridade"])
                if atividade["prioridade"] in PRIORIDADES
                else 1,
                key=f"prio_e_{atividade_id}"
            )

        with c4:

            tipo_e = st.selectbox(
                "Tipo",
                TIPOS,
                index=TIPOS.index(atividade["tipo"])
                if atividade["tipo"] in TIPOS
                else 0,
                key=f"tipo_e_{atividade_id}"
            )

        with c5:

            status_e = st.selectbox(
                "Status",
                STATUS_LIST,
                index=STATUS_LIST.index(atividade["status"])
                if atividade["status"] in STATUS_LIST
                else 0,
                key=f"status_e_{atividade_id}"
            )

        st.markdown("---")

        col_s, col_d = st.columns(2)

        with col_s:

            if st.button(
                "Salvar alterações",
                icon=":material/save:",
                type="primary",
                width="stretch",
                key=f"salvar_e_{atividade_id}"
            ):

                atualizar_atividade(
                    atividade_id=int(atividade_id),
                    titulo=titulo_e,
                    descricao=descricao_e,
                    data_atividade=data_e,
                    hora=hora_e,
                    prioridade=prioridade_e,
                    tipo=tipo_e,
                    status=status_e
                )

                st.success("Atualizada!")

                st.rerun()

        with col_d:

            if st.button(
                "Excluir",
                icon=":material/delete:",
                width="stretch",
                key=f"del_e_{atividade_id}"
            ):

                deletar_atividade(
                    int(atividade_id)
                )

                st.success("Excluída.")

                st.rerun()


# =========================================
# MODAL - NOVA ATIVIDADE
# =========================================

@st.dialog("Agendar atividade", width="large")
def modal_nova_atividade(clientes_df):

    prefill = st.session_state.get(
        "prefill_nova_atividade",
        None
    )

    st.caption(
        "Agende uma atividade manualmente ou use uma sugestão automática do CRM."
    )

    clientes_opcoes = {
        f"{row['id']} - {row['nome']}": int(row["id"])
        for _, row in clientes_df.iterrows()
    }

    if not clientes_opcoes:
        st.warning("Nenhum cliente cadastrado para vincular à atividade.")
        return

    cliente_labels = list(clientes_opcoes.keys())

    cliente_index = 0

    if prefill and prefill.get("cliente_id"):

        for i, label in enumerate(cliente_labels):

            if clientes_opcoes[label] == int(prefill["cliente_id"]):

                cliente_index = i

                break

    titulo_default = prefill["titulo"] if prefill else ""
    descricao_default = prefill["descricao"] if prefill else ""
    tipo_default = prefill["tipo"] if prefill else "Ligação"
    prioridade_default = prefill["prioridade"] if prefill else "Normal"

    data_default = prefill["data_atividade"] if prefill else pd.to_datetime(
        st.session_state.data_selecionada
    ).date()

    hora_default = prefill["hora"] if prefill else time(9, 0)

    with st.form(
        "form_modal_nova_atividade",
        clear_on_submit=False
    ):

        c1, c2 = st.columns([2, 1])

        with c1:

            titulo = st.text_input(
                "Título da atividade",
                value=titulo_default,
                placeholder="Ex: Ligação comercial - Cliente X"
            )

        with c2:

            tipo = st.selectbox(
                "Tipo",
                TIPOS,
                index=TIPOS.index(tipo_default)
                if tipo_default in TIPOS
                else 0
            )

        descricao = st.text_area(
            "Descrição",
            value=descricao_default,
            placeholder="Detalhes da atividade...",
            height=120
        )

        c3, c4 = st.columns(2)

        with c3:

            data_atividade = st.date_input(
                "Data",
                value=data_default
            )

        with c4:

            hora = st.time_input(
                "Horário",
                value=hora_default
            )

        c5, c6 = st.columns(2)

        with c5:

            prioridade = st.selectbox(
                "Prioridade",
                PRIORIDADES,
                index=PRIORIDADES.index(prioridade_default)
                if prioridade_default in PRIORIDADES
                else 1
            )

        with c6:

            cliente_label = st.selectbox(
                "Cliente",
                cliente_labels,
                index=cliente_index
            )

        st.markdown("---")

        col_salvar, col_cancelar = st.columns(2)

        with col_salvar:

            salvar = st.form_submit_button(
                "Agendar atividade",
                icon=":material/event_available:",
                width="stretch",
                type="primary"
            )

        with col_cancelar:

            cancelar = st.form_submit_button(
                "Cancelar",
                width="stretch"
            )

    if salvar:

        if not titulo.strip():

            st.error("Informe o título da atividade.")

            return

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

        st.session_state.abrir_modal_nova_atividade = False
        st.session_state.prefill_nova_atividade = None

        st.rerun()

    if cancelar:

        st.session_state.abrir_modal_nova_atividade = False
        st.session_state.prefill_nova_atividade = None

        st.rerun()


# =========================================
# HEADER
# =========================================

st.markdown(
    '<div class="main-title">Agenda Inteligente</div>',
    unsafe_allow_html=True
)

st.markdown(
    '<div class="main-subtitle">Calendário operacional com tarefas, acompanhamento comercial e sugestões automáticas do CRM.</div>',
    unsafe_allow_html=True
)


# =========================================
# DADOS
# =========================================

atividades_df = buscar_atividades()

clientes_df = buscar_clientes()


# =========================================
# SESSION
# =========================================

if "data_selecionada" not in st.session_state:
    st.session_state.data_selecionada = date.today().isoformat()

if "atividade_selecionada_id" not in st.session_state:
    st.session_state.atividade_selecionada_id = None

if "abrir_modal_agenda" not in st.session_state:
    st.session_state.abrir_modal_agenda = None

if "abrir_modal_nova_atividade" not in st.session_state:
    st.session_state.abrir_modal_nova_atividade = False

if "prefill_nova_atividade" not in st.session_state:
    st.session_state.prefill_nova_atividade = None

if "sugestao_atividade" not in st.session_state:
    st.session_state.sugestao_atividade = gerar_sugestao_aleatoria(
        clientes_df
    )


# =========================================
# KPIs
# =========================================

hoje = date.today()

fim_semana = hoje + timedelta(days=7)

if not atividades_df.empty:

    df_dt = atividades_df.copy()

    df_dt["data_atividade"] = pd.to_datetime(
        df_dt["data_atividade"]
    ).dt.date

    total_ativ = len(df_dt)

    pendentes = len(
        df_dt[
            df_dt["status"] == "Pendente"
        ]
    )

    concluidas = len(
        df_dt[
            df_dt["status"] == "Concluída"
        ]
    )

    hoje_qtd = len(
        df_dt[
            df_dt["data_atividade"] == hoje
        ]
    )

    vencidas = len(
        df_dt[
            (df_dt["data_atividade"] < hoje)
            & (df_dt["status"] == "Pendente")
        ]
    )

    semana_qtd = len(
        df_dt[
            (df_dt["data_atividade"] >= hoje)
            & (df_dt["data_atividade"] <= fim_semana)
        ]
    )

else:

    total_ativ = 0
    pendentes = 0
    concluidas = 0
    hoje_qtd = 0
    vencidas = 0
    semana_qtd = 0


k1, k2, k3, k4, k5 = st.columns(5)

with k1:

    st.metric("Total", total_ativ)

with k2:

    st.metric("Hoje", hoje_qtd)

with k3:

    st.metric("Próx. 7 dias", semana_qtd)

with k4:

    st.metric("Pendentes", pendentes)

with k5:

    st.metric("Vencidas", vencidas)


# =========================================
# EVENTOS DO CALENDÁRIO
# =========================================

eventos = []

for _, row in atividades_df.iterrows():

    if row["status"] == "Concluída":

        cor = COR_CONCLUIDA

    else:

        cor = COR_PRIORIDADE.get(
            row["prioridade"],
            "#4F7DFF"
        )

    eventos.append({
        "id": str(row["id"]),
        "title": row["titulo"],
        "start": str(row["data_atividade"]),
        "backgroundColor": cor,
        "borderColor": cor,
        "textColor": "#0B1120"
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
    "selectable": True,
    "dayMaxEvents": 3,
}


# =========================================
# LEGENDA
# =========================================

def legenda_item(cor, label):

    return (
        f'<div style="display:flex; align-items:center; gap:6px;">'
        f'<span style="width:10px; height:10px; border-radius:3px; background:{cor}; display:inline-block;"></span>'
        f' {label}</div>'
    )


st.markdown(f"""
<div style="display:flex; gap:18px; flex-wrap:wrap; margin: 20px 0 12px 0; font-size:12px; color:var(--text-3);">
    {legenda_item('#FB6B6B', 'Alta')}
    {legenda_item('#F5B544', 'Média')}
    {legenda_item('#4F7DFF', 'Normal')}
    {legenda_item('#64748B', 'Baixa')}
    {legenda_item('#10D9A0', 'Concluída')}
</div>
""", unsafe_allow_html=True)


# =========================================
# LAYOUT — CALENDÁRIO + PAINEL DO DIA
# =========================================

cal_col, panel_col = st.columns([3, 1.2])

with cal_col:

    calendario_state = calendar(
        events=eventos,
        options=calendar_options,
        key="agenda_calendar"
    )


if calendario_state:

    date_click = calendario_state.get(
        "dateClick"
    )

    if date_click:

        if isinstance(date_click, dict):

            st.session_state.data_selecionada = (
                date_click.get("dateStr")
                or date_click.get("date")
                or st.session_state.data_selecionada
            )

        elif isinstance(date_click, str):

            st.session_state.data_selecionada = date_click

    event_click = calendario_state.get(
        "eventClick"
    )

    if event_click and isinstance(event_click, dict):

        event = event_click.get(
            "event",
            {}
        )

        if event.get("id"):

            atividade_clicada_id = int(
                event["id"]
            )

            st.session_state.atividade_selecionada_id = atividade_clicada_id

            st.session_state.abrir_modal_agenda = atividade_clicada_id


if st.session_state.abrir_modal_agenda is not None:

    modal_atividade(
        st.session_state.abrir_modal_agenda,
        atividades_df
    )

    st.session_state.abrir_modal_agenda = None


with panel_col:

    data_sel = st.session_state.data_selecionada

    try:

        data_sel_fmt = pd.to_datetime(
            data_sel
        ).strftime("%d de %B, %Y")

    except Exception:

        data_sel_fmt = data_sel

    icone_cal = icon_html(
        "event",
        size=18,
        color="var(--accent)"
    )

    st.markdown(f"""
    <div class="glass-card" style="padding:18px; margin-bottom:16px;">
        <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:1.4px; color:var(--text-3); margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            {icone_cal} Data Selecionada
        </div>
        <div style="font-size:22px; font-weight:800; color:var(--text-1); letter-spacing:-0.4px; text-transform:capitalize;">
            {data_sel_fmt}
        </div>
    </div>
    """, unsafe_allow_html=True)

    atividades_do_dia = atividades_df[
        atividades_df["data_atividade"].astype(str) == data_sel
    ]

    st.markdown(
        f'<div class="section-label" style="margin-top:8px;">Atividades do dia ({len(atividades_do_dia)})</div>',
        unsafe_allow_html=True
    )

    if atividades_do_dia.empty:

        st.info("Nenhuma atividade agendada para esta data.")

    else:

        atividades_do_dia = atividades_do_dia.sort_values(
            "hora",
            na_position="last"
        )

        for _, atividade in atividades_do_dia.iterrows():

            st.markdown(
                card_atividade_html(atividade),
                unsafe_allow_html=True
            )

            col_a, col_b = st.columns(2)

            with col_a:

                if atividade["status"] != "Concluída":

                    if st.button(
                        "Concluir",
                        icon=":material/check:",
                        key=f"concluir_{atividade['id']}",
                        width="stretch"
                    ):

                        concluir_atividade(
                            int(atividade["id"])
                        )

                        st.rerun()

                else:

                    st.button(
                        "Concluída",
                        icon=":material/check_circle:",
                        key=f"done_{atividade['id']}",
                        width="stretch",
                        disabled=True
                    )

            with col_b:

                if st.button(
                    "Abrir",
                    icon=":material/open_in_new:",
                    key=f"abrir_{atividade['id']}",
                    width="stretch",
                    type="primary"
                ):

                    st.session_state.abrir_modal_agenda = int(
                        atividade["id"]
                    )

                    st.rerun()


# =========================================
# SUGESTÕES AUTOMÁTICAS
# =========================================

st.markdown("---")

st.markdown("### Sugestão inteligente de próxima atividade")

sugestao = st.session_state.sugestao_atividade

if sugestao is None:

    st.info("Nenhuma sugestão disponível.")

else:

    with st.container(border=True):

        st.subheader(sugestao["cliente_nome"])

        col_info1, col_info2 = st.columns(2)

        with col_info1:

            st.write(f"**Etapa atual:** {sugestao['etapa']}")

        with col_info2:

            st.write(f"**Próxima etapa:** {sugestao['proxima_etapa'] or '-'}")

        st.write(
            f"**Progresso da etapa:** {sugestao['progresso_pct']} "
            f"— {sugestao['concluidos']} de {sugestao['total']} atividades concluídas"
        )

        st.progress(
            sugestao["progresso"],
            text=f"{sugestao['progresso_pct']} concluído"
        )

        st.markdown("**Próxima atividade sugerida:**")

        st.info(
            sugestao["proxima_atividade"]
        )

    col_s1, col_s2 = st.columns(2)

    with col_s1:

        if st.button(
            "Sortear outro cliente",
            icon=":material/casino:",
            width="stretch"
        ):

            st.session_state.sugestao_atividade = gerar_sugestao_aleatoria(
                clientes_df
            )

            st.rerun()

    with col_s2:

        if st.button(
            "Agendar esta sugestão",
            icon=":material/event_available:",
            type="primary",
            width="stretch"
        ):

            st.session_state.prefill_nova_atividade = montar_prefill_sugestao(
                sugestao
            )

            st.session_state.abrir_modal_nova_atividade = True

            st.rerun()


# =========================================
# BOTÃO FLUTUANTE FIXO - NOVA ATIVIDADE
# =========================================

if st.button(
    "+",
    key="btn_fab_nova_atividade",
    help="Agendar nova atividade"
):

    st.session_state.prefill_nova_atividade = None

    st.session_state.abrir_modal_nova_atividade = True

    st.rerun()


# =========================================
# ABRIR MODAL - NOVA ATIVIDADE
# =========================================

if st.session_state.abrir_modal_nova_atividade:

    modal_nova_atividade(
        clientes_df
    )