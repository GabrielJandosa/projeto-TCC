import streamlit as st
import pandas as pd
from datetime import date, timedelta

from database import engine, buscar_oportunidades
from services.cliente import buscar_clientes


st.set_page_config(
    page_title="Dashboard Tático",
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

.main-title {
    font-size: 38px;
    font-weight: 800;
    color: white;
    margin-bottom: 4px;
}

.main-subtitle {
    font-size: 15px;
    color: #94A3B8;
    margin-bottom: 30px;
}

.card {
    background: #172033;
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 22px;
    padding: 24px;
    min-height: 145px;
    box-shadow: 0 12px 32px rgba(0,0,0,0.25);
}

.card-small {
    background: #172033;
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 18px;
    padding: 20px;
    min-height: 120px;
    box-shadow: 0 10px 26px rgba(0,0,0,0.22);
}

.card-title {
    font-size: 13px;
    color: #94A3B8;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 12px;
}

.card-value {
    font-size: 32px;
    font-weight: 800;
    color: white;
    line-height: 1.1;
}

.card-sub {
    margin-top: 10px;
    color: #CBD5E1;
    font-size: 13px;
}

.card-success {
    border-left: 5px solid #22C55E;
}

.card-warning {
    border-left: 5px solid #EAB308;
}

.card-danger {
    border-left: 5px solid #EF4444;
}

.card-info {
    border-left: 5px solid #3B82F6;
}

.section-card {
    background: #111827;
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 22px;
    padding: 24px;
    margin-top: 16px;
    box-shadow: 0 10px 28px rgba(0,0,0,0.20);
}

.section-title {
    font-size: 19px;
    font-weight: 700;
    color: white;
    margin-bottom: 16px;
}

.feedback-title {
    font-size: 16px;
    font-weight: 700;
    color: white;
    margin-bottom: 8px;
}

.feedback-text {
    color: #CBD5E1;
    font-size: 14px;
    line-height: 1.5;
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
# FUNÇÕES
# =========================================

def formatar_valor(valor):
    try:
        return f"R$ {float(valor):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    except Exception:
        return "R$ 0,00"


def card(titulo, valor, subtitulo="", tipo="info"):
    classe = {
        "success": "card-success",
        "warning": "card-warning",
        "danger": "card-danger",
        "info": "card-info"
    }.get(tipo, "card-info")

    st.markdown(f"""
    <div class="card {classe}">
        <div class="card-title">{titulo}</div>
        <div class="card-value">{valor}</div>
        <div class="card-sub">{subtitulo}</div>
    </div>
    """, unsafe_allow_html=True)


def card_pequeno(titulo, valor, subtitulo="", tipo="info"):
    classe = {
        "success": "card-success",
        "warning": "card-warning",
        "danger": "card-danger",
        "info": "card-info"
    }.get(tipo, "card-info")

    st.markdown(f"""
    <div class="card-small {classe}">
        <div class="card-title">{titulo}</div>
        <div class="card-value">{valor}</div>
        <div class="card-sub">{subtitulo}</div>
    </div>
    """, unsafe_allow_html=True)


def feedback_card(titulo, texto, tipo="info"):
    classe = {
        "success": "card-success",
        "warning": "card-warning",
        "danger": "card-danger",
        "info": "card-info"
    }.get(tipo, "card-info")

    st.markdown(f"""
    <div class="card-small {classe}">
        <div class="feedback-title">{titulo}</div>
        <div class="feedback-text">{texto}</div>
    </div>
    """, unsafe_allow_html=True)


def carregar_atividades():
    try:
        query = """
            SELECT
                a.*,
                c.nome AS cliente_nome,
                c.segmento AS cliente_segmento
            FROM atividades_agenda a
            LEFT JOIN clientes c
                ON a.cliente_id = c.id
            ORDER BY a.data_atividade DESC
        """

        return pd.read_sql(query, engine)

    except Exception:
        return pd.DataFrame(columns=[
            "id",
            "titulo",
            "descricao",
            "data_atividade",
            "hora",
            "status",
            "prioridade",
            "tipo",
            "cliente_id",
            "responsavel_id",
            "cliente_nome",
            "cliente_segmento"
        ])


def carregar_fechamentos():
    try:
        query = """
            SELECT
                cliente_id,
                valor_antigo,
                valor_novo,
                created_at
            FROM historico_cliente
            WHERE campo_alterado = 'etapa'
              AND valor_novo = 'Ganhou'
        """

        return pd.read_sql(query, engine)

    except Exception:
        return pd.DataFrame(columns=[
            "cliente_id",
            "valor_antigo",
            "valor_novo",
            "created_at"
        ])


def obter_oportunidade(segmento, mercado_df):
    oportunidade = mercado_df[
        mercado_df["grupo"] == segmento
    ]

    if not oportunidade.empty:
        return oportunidade.iloc[0]["oportunidade"]

    return "-"


def calcular_qualidade_carteira(clientes_df, mercado_df):
    pesos = {
        "SEGMENTO PROMISSOR": 4,
        "NICHO DE OPORTUNIDADE": 3,
        "MERCADO MADURO": 2,
        "BAIXO DINAMISMO": 1
    }

    scores = []

    for _, cliente in clientes_df.iterrows():
        oportunidade = obter_oportunidade(
            cliente["segmento"],
            mercado_df
        )

        if oportunidade in pesos:
            scores.append(pesos[oportunidade])

    if len(scores) == 0:
        return "Sem dados", 0

    media = sum(scores) / len(scores)

    if media >= 3.2:
        return "Forte", media

    if media >= 2:
        return "Equilibrada", media

    return "Fraca", media


def inicio_fim_semana():
    hoje = date.today()
    inicio = hoje - timedelta(days=hoje.weekday())
    fim = inicio + timedelta(days=6)

    return inicio, fim


def preparar_datas_atividades(df):
    if df.empty:
        return df

    df = df.copy()
    df["data_atividade"] = pd.to_datetime(df["data_atividade"]).dt.date

    return df


def grafico_atividades_por_dia(df, inicio, fim):
    dias = pd.date_range(inicio, fim)

    base = pd.DataFrame({
        "data": dias.date
    })

    if df.empty:
        base["atividades"] = 0
    else:
        contagem = (
            df.groupby("data_atividade")
            .size()
            .reset_index(name="atividades")
        )

        base = base.merge(
            contagem,
            left_on="data",
            right_on="data_atividade",
            how="left"
        )

        base["atividades"] = base["atividades"].fillna(0)

    base["dia"] = pd.to_datetime(base["data"]).dt.strftime("%d/%m")

    return base[["dia", "atividades"]].set_index("dia")


# =========================================
# DADOS
# =========================================

clientes_df = buscar_clientes()
atividades_df = preparar_datas_atividades(carregar_atividades())
mercado_df = buscar_oportunidades()
fechamentos_df = carregar_fechamentos()

hoje = date.today()
inicio_semana, fim_semana = inicio_fim_semana()
inicio_mes = hoje.replace(day=1)

if not fechamentos_df.empty:
    fechamentos_df["created_at"] = pd.to_datetime(fechamentos_df["created_at"]).dt.date


# =========================================
# HEADER
# =========================================

st.markdown("""
<div class="main-title">Dashboard Tático</div>
<div class="main-subtitle">
Indicadores comerciais para gestão da carteira, atividades, visitas e conversão.
</div>
""", unsafe_allow_html=True)


# =========================================
# FILTROS
# =========================================

f1, f2, f3 = st.columns(3)

with f1:
    filtro_etapa = st.selectbox(
        "Etapa",
        ["Todas", "Frio", "Morno", "Quente", "Ganhou", "Perdeu"]
    )

with f2:
    filtro_segmento = st.selectbox(
        "Segmento",
        ["Todos"] + sorted(clientes_df["segmento"].dropna().unique().tolist())
        if not clientes_df.empty else ["Todos"]
    )

with f3:
    filtro_visao = st.selectbox(
        "Período de análise",
        ["Semana atual", "Mês atual"]
    )


clientes_filtrado = clientes_df.copy()

if filtro_etapa != "Todas":
    clientes_filtrado = clientes_filtrado[
        clientes_filtrado["etapa"] == filtro_etapa
    ]

if filtro_segmento != "Todos":
    clientes_filtrado = clientes_filtrado[
        clientes_filtrado["segmento"] == filtro_segmento
    ]


# =========================================
# CÁLCULOS CARTEIRA
# =========================================

total_clientes = len(clientes_filtrado)
valor_carteira = clientes_filtrado["valor"].sum() if not clientes_filtrado.empty else 0
clientes_ativos = len(clientes_filtrado[clientes_filtrado["etapa"] == "Ganhou"]) if not clientes_filtrado.empty else 0
leads_abertos = len(clientes_filtrado[clientes_filtrado["etapa"].isin(["Frio", "Morno", "Quente"])]) if not clientes_filtrado.empty else 0
ticket_medio = valor_carteira / total_clientes if total_clientes > 0 else 0

qualidade_carteira, score_carteira = calcular_qualidade_carteira(
    clientes_filtrado,
    mercado_df
)

ganhos_total = len(clientes_df[clientes_df["etapa"] == "Ganhou"]) if not clientes_df.empty else 0
perdidos_total = len(clientes_df[clientes_df["etapa"] == "Perdeu"]) if not clientes_df.empty else 0


# =========================================
# PERÍODO
# =========================================

if filtro_visao == "Semana atual":
    periodo_inicio = inicio_semana
    periodo_fim = fim_semana
else:
    periodo_inicio = inicio_mes
    periodo_fim = hoje


atividades_periodo = atividades_df[
    (atividades_df["data_atividade"] >= periodo_inicio)
    &
    (atividades_df["data_atividade"] <= periodo_fim)
] if not atividades_df.empty else atividades_df


atividades_semana = atividades_df[
    (atividades_df["data_atividade"] >= inicio_semana)
    &
    (atividades_df["data_atividade"] <= fim_semana)
] if not atividades_df.empty else atividades_df


atividades_mes = atividades_df[
    (atividades_df["data_atividade"] >= inicio_mes)
    &
    (atividades_df["data_atividade"] <= hoje)
] if not atividades_df.empty else atividades_df


visitas_semana = atividades_semana[
    atividades_semana["tipo"] == "Visita"
] if not atividades_semana.empty else atividades_semana


visitas_feitas_semana = visitas_semana[
    visitas_semana["status"] == "Concluída"
] if not visitas_semana.empty else visitas_semana


atividades_pendentes = atividades_df[
    atividades_df["status"] == "Pendente"
] if not atividades_df.empty else atividades_df


atividades_vencidas = atividades_pendentes[
    atividades_pendentes["data_atividade"] < hoje
] if not atividades_pendentes.empty else atividades_pendentes


if not fechamentos_df.empty:
    fechados_semana = fechamentos_df[
        (fechamentos_df["created_at"] >= inicio_semana)
        &
        (fechamentos_df["created_at"] <= fim_semana)
    ]

    fechados_mes = fechamentos_df[
        (fechamentos_df["created_at"] >= inicio_mes)
        &
        (fechamentos_df["created_at"] <= hoje)
    ]
else:
    fechados_semana = pd.DataFrame()
    fechados_mes = pd.DataFrame()


# =========================================
# CARDS PRINCIPAIS
# =========================================

c1, c2, c3, c4 = st.columns(4)

with c1:
    card(
        "Clientes na carteira",
        total_clientes,
        "Total de clientes no filtro atual",
        "info"
    )

with c2:
    card(
        "Valor da carteira",
        formatar_valor(valor_carteira),
        "Potencial financeiro da carteira",
        "success"
    )

with c3:
    card(
        "Clientes ativos",
        clientes_ativos,
        "Clientes em etapa Ganhou",
        "success"
    )

with c4:
    card(
        "Leads em aberto",
        leads_abertos,
        "Clientes em Frio, Morno ou Quente",
        "warning"
    )


st.markdown("<br>", unsafe_allow_html=True)

c5, c6, c7, c8 = st.columns(4)

with c5:
    card_pequeno(
        "Ticket médio",
        formatar_valor(ticket_medio),
        "Valor médio por cliente",
        "info"
    )

with c6:
    card_pequeno(
        "Qualidade da carteira",
        qualidade_carteira,
        f"Score médio: {score_carteira:.2f}",
        "success" if score_carteira >= 3 else "warning"
    )

with c7:
    card_pequeno(
        "Negócios fechados",
        ganhos_total,
        "Total de clientes ganhos",
        "success"
    )

with c8:
    card_pequeno(
        "Negócios perdidos",
        perdidos_total,
        "Total de clientes perdidos",
        "danger"
    )


# =========================================
# ATIVIDADES
# =========================================

st.markdown("""
<div class="section-card">
    <div class="section-title">Atividades e rotina comercial</div>
</div>
""", unsafe_allow_html=True)

a1, a2, a3, a4, a5 = st.columns(5)

with a1:
    card_pequeno(
        "Atividades no período",
        len(atividades_periodo),
        filtro_visao,
        "info"
    )

with a2:
    card_pequeno(
        "Visitas na semana",
        len(visitas_feitas_semana),
        "Visitas concluídas",
        "success" if len(visitas_feitas_semana) >= 10 else "warning"
    )

with a3:
    card_pequeno(
        "Pendentes",
        len(atividades_pendentes),
        "Atividades ainda abertas",
        "warning"
    )

with a4:
    card_pequeno(
        "Vencidas",
        len(atividades_vencidas),
        "Pendências atrasadas",
        "danger" if len(atividades_vencidas) > 0 else "success"
    )

with a5:
    card_pequeno(
        "Fechados no mês",
        len(fechados_mes),
        "Negócios ganhos no mês",
        "success"
    )


# =========================================
# GRÁFICOS
# =========================================

st.markdown("<br>", unsafe_allow_html=True)

g1, g2 = st.columns(2)

with g1:
    st.markdown('<div class="section-card"><div class="section-title">Atividades por dia na semana</div>', unsafe_allow_html=True)

    grafico_semana = grafico_atividades_por_dia(
        atividades_semana,
        inicio_semana,
        fim_semana
    )

    st.bar_chart(grafico_semana)

    st.markdown('</div>', unsafe_allow_html=True)


with g2:
    st.markdown('<div class="section-card"><div class="section-title">Atividades por dia no mês</div>', unsafe_allow_html=True)

    if not atividades_mes.empty:
        atividades_mes_chart = (
            atividades_mes
            .groupby("data_atividade")
            .size()
            .reset_index(name="atividades")
        )

        atividades_mes_chart["dia"] = pd.to_datetime(
            atividades_mes_chart["data_atividade"]
        ).dt.strftime("%d/%m")

        st.bar_chart(
            atividades_mes_chart[["dia", "atividades"]].set_index("dia")
        )
    else:
        st.info("Sem atividades registradas no mês.")

    st.markdown('</div>', unsafe_allow_html=True)


g3, g4 = st.columns(2)

with g3:
    st.markdown('<div class="section-card"><div class="section-title">Distribuição da carteira por etapa</div>', unsafe_allow_html=True)

    if not clientes_df.empty:
        funil_chart = (
            clientes_df
            .groupby("etapa")
            .size()
            .reset_index(name="clientes")
        )

        st.bar_chart(
            funil_chart.set_index("etapa")
        )
    else:
        st.info("Sem clientes cadastrados.")

    st.markdown('</div>', unsafe_allow_html=True)


with g4:
    st.markdown('<div class="section-card"><div class="section-title">Atividades por tipo</div>', unsafe_allow_html=True)

    if not atividades_periodo.empty:
        tipo_chart = (
            atividades_periodo
            .groupby("tipo")
            .size()
            .reset_index(name="quantidade")
        )

        st.bar_chart(
            tipo_chart.set_index("tipo")
        )
    else:
        st.info("Sem atividades no período.")

    st.markdown('</div>', unsafe_allow_html=True)


# =========================================
# FEEDBACKS
# =========================================

st.markdown("<br>", unsafe_allow_html=True)

st.markdown("""
<div class="section-card">
    <div class="section-title">Feedbacks táticos para o vendedor</div>
</div>
""", unsafe_allow_html=True)

fb1, fb2, fb3 = st.columns(3)

with fb1:
    visitas_qtd = len(visitas_feitas_semana)

    if visitas_qtd < 5:
        feedback_card(
            "Visitas abaixo do mínimo",
            f"Foram feitas {visitas_qtd} visitas nesta semana. Recomendado: pelo menos 10 visitas semanais.",
            "danger"
        )
    elif visitas_qtd < 10:
        feedback_card(
            "Volume de visitas moderado",
            f"Foram feitas {visitas_qtd} visitas. Recomenda-se alcançar 10 visitas para aumentar a chance de conversão.",
            "warning"
        )
    else:
        feedback_card(
            "Bom ritmo de visitas",
            f"Foram feitas {visitas_qtd} visitas nesta semana.",
            "success"
        )


with fb2:
    if len(atividades_vencidas) > 0:
        feedback_card(
            "Atividades vencidas",
            f"Existem {len(atividades_vencidas)} atividades vencidas. Revise pendências antes de abrir novas prospecções.",
            "danger"
        )
    else:
        feedback_card(
            "Rotina controlada",
            "Não há atividades vencidas. A rotina comercial está organizada.",
            "success"
        )


with fb3:
    clientes_quentes = len(clientes_df[clientes_df["etapa"] == "Quente"]) if not clientes_df.empty else 0
    followups_semana = len(
        atividades_semana[
            atividades_semana["tipo"] == "Follow-up"
        ]
    ) if not atividades_semana.empty else 0

    if clientes_quentes > 0 and followups_semana < clientes_quentes:
        feedback_card(
            "Follow-up insuficiente",
            f"Há {clientes_quentes} clientes quentes e apenas {followups_semana} follow-ups na semana.",
            "warning"
        )
    else:
        feedback_card(
            "Acompanhamento adequado",
            "O acompanhamento dos clientes quentes está dentro do esperado.",
            "success"
        )


fb4, fb5, fb6 = st.columns(3)

with fb4:
    if len(fechados_mes) == 0 and ganhos_total == 0:
        feedback_card(
            "Sem negócios fechados",
            "Nenhum negócio fechado registrado. Priorize clientes em etapa Quente.",
            "warning"
        )
    elif len(fechados_mes) == 0:
        feedback_card(
            "Sem fechamento no mês",
            "Existem clientes ganhos, mas nenhum fechamento registrado no histórico deste mês.",
            "info"
        )
    else:
        feedback_card(
            "Fechamentos no mês",
            f"{len(fechados_mes)} negócio(s) fechado(s) no mês.",
            "success"
        )


with fb5:
    if score_carteira < 2 and total_clientes > 0:
        feedback_card(
            "Carteira com baixa oportunidade",
            "A carteira apresenta baixa qualidade média. Recomenda-se prospectar segmentos mais promissores.",
            "warning"
        )
    elif score_carteira >= 3:
        feedback_card(
            "Carteira estratégica",
            "A carteira possui boa concentração em segmentos de oportunidade.",
            "success"
        )
    else:
        feedback_card(
            "Carteira equilibrada",
            "A carteira está equilibrada, mas ainda há espaço para melhorar o potencial dos segmentos.",
            "info"
        )


with fb6:
    if leads_abertos > 0 and len(atividades_periodo) == 0:
        feedback_card(
            "Leads sem movimentação",
            "Existem leads em aberto sem atividades no período. Agende contatos, visitas ou follow-ups.",
            "warning"
        )
    else:
        feedback_card(
            "Carteira em movimento",
            "A carteira possui movimentação comercial no período analisado.",
            "success"
        )


# =========================================
# TABELAS
# =========================================

st.markdown("<br>", unsafe_allow_html=True)

t1, t2 = st.columns(2)

with t1:
    st.markdown('<div class="section-card"><div class="section-title">Atividades recentes</div>', unsafe_allow_html=True)

    if atividades_df.empty:
        st.info("Nenhuma atividade cadastrada.")
    else:
        st.dataframe(
            atividades_df[
                [
                    "titulo",
                    "tipo",
                    "status",
                    "prioridade",
                    "data_atividade",
                    "cliente_nome"
                ]
            ].head(15),
            width="stretch"
        )

    st.markdown('</div>', unsafe_allow_html=True)


with t2:
    st.markdown('<div class="section-card"><div class="section-title">Clientes por etapa</div>', unsafe_allow_html=True)

    if clientes_df.empty:
        st.info("Nenhum cliente cadastrado.")
    else:
        resumo_etapa = (
            clientes_df
            .groupby("etapa")
            .agg(
                qtd_clientes=("id", "count"),
                valor_total=("valor", "sum")
            )
            .reset_index()
        )

        resumo_etapa["valor_total"] = resumo_etapa["valor_total"].apply(
            formatar_valor
        )

        st.dataframe(
            resumo_etapa,
            width="stretch"
        )

    st.markdown('</div>', unsafe_allow_html=True)