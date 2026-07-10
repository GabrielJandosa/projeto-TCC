import streamlit as st
from pathlib import Path
from datetime import datetime
from assets.styles import aplicar_css

st.set_page_config(
    page_title="HorizonCRM",
    page_icon="🌎",
    layout="wide",
    initial_sidebar_state="expanded"
)

aplicar_css()


# =========================================
# LOGO E SIDEBAR
# =========================================

logo_path = Path("assets/home.png")
if logo_path.exists():
    st.logo(str(logo_path), size="large")


st.sidebar.markdown("""
<div style="
    padding: 24px 8px 20px 8px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 20px;
">
    <div style="
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 2px;
        color: var(--text-3);
        text-transform: uppercase;
        margin-bottom: 8px;
    ">
        CRM
    </div>
    <div style="
        font-size: 38px;
        font-weight: 900;
        line-height: 0.95;
        letter-spacing: -1.5px;
        background: linear-gradient(135deg, #F8FAFC 0%, #4F7DFF 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
    ">
        HORIZON
    </div>
    <div style="
        margin-top: 12px;
        font-size: 11px;
        color: var(--text-3);
        line-height: 1.5;
    ">
        Controle seu horizonte...<br>Domine seus clientes...<br>Expanda seu território!
    </div>
</div>
""", unsafe_allow_html=True)


# =========================================
# CSS LOCAL — landing
# =========================================

st.markdown("""
<style>
.hero-wrap {
    text-align: center;
    padding: 16px 20px 24px 20px;
    margin-bottom: 8px;
    position: relative;
}

/* Glow atrás da logo */
.hero-logo-glow {
    position: relative;
    margin: 16px auto 20px auto;
    width: 100%;
    display: flex;
    justify-content: center;
}
.hero-logo-glow::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 360px;
    height: 360px;
    background: radial-gradient(circle, var(--accent-glow) 0%, transparent 65%);
    opacity: 0.45;
    pointer-events: none;
    z-index: 0;
    filter: blur(10px);
}
.hero-logo-glow [data-testid="stImage"] {
    position: relative;
    z-index: 1;
}
.hero-logo-glow [data-testid="stImage"] img {
    border-radius: var(--r-lg);
    box-shadow: 0 20px 60px rgba(0,0,0,.5), 0 0 0 1px var(--border-md);
}

.hero-tag {
    display: inline-block;
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--accent-sub);
    border: 1px solid var(--accent-glow);
    color: #93B3FF;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    margin-bottom: 8px;
}
.hero-title {
    font-size: 56px;
    font-weight: 900;
    line-height: 1.0;
    letter-spacing: -2.5px;
    background: linear-gradient(135deg, #F8FAFC 0%, #94A3B8 60%, #4F7DFF 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 14px;
}
.hero-subtitle {
    font-size: 15px;
    color: var(--text-2);
    max-width: 620px;
    margin: 0 auto;
    line-height: 1.6;
    font-weight: 400;
}
.hero-meta {
    color: var(--text-4);
    font-size: 12px;
    margin-top: 18px;
    font-family: 'JetBrains Mono', monospace;
    letter-spacing: 0.5px;
}

.nav-grid-label {
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 2px;
    color: var(--text-4);
    text-transform: uppercase;
    margin: 36px 0 20px 0;
    position: relative;
}
.nav-grid-label::before,
.nav-grid-label::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 80px;
    height: 1px;
    background: var(--border);
}
.nav-grid-label::before { left: calc(50% - 140px); }
.nav-grid-label::after  { right: calc(50% - 140px); }

.nav-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 22px 20px;
    box-shadow: var(--sh-sm);
    transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;
    min-height: 170px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}
.nav-card::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at top right, var(--accent-glow), transparent 60%);
    opacity: 0;
    transition: opacity 0.22s ease;
    pointer-events: none;
}
.nav-card:hover::after { opacity: 0.5; }
.nav-icon {
    width: 42px;
    height: 42px;
    border-radius: var(--r-sm);
    background: var(--accent-sub);
    border: 1px solid var(--accent-glow);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    margin-bottom: 14px;
}
.nav-card-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--text-1);
    margin-bottom: 4px;
    letter-spacing: -0.2px;
}
.nav-card-desc {
    font-size: 12px;
    color: var(--text-3);
    line-height: 1.5;
}
.nav-card-arrow {
    margin-top: 14px;
    color: var(--text-3);
    font-size: 18px;
    transition: transform 0.2s ease, color 0.2s ease;
}
.nav-card:hover .nav-card-arrow {
    transform: translateX(4px);
    color: var(--accent);
}

/* Botões "invisíveis" sobre os cards */
.nav-button-wrap .stButton > button {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    height: 38px !important;
    color: var(--accent) !important;
    font-weight: 600 !important;
    font-size: 12px !important;
    text-transform: uppercase;
    letter-spacing: 1px;
    padding: 0 !important;
}
.nav-button-wrap .stButton > button:hover {
    background: var(--accent-sub) !important;
    color: #93B3FF !important;
    transform: none !important;
}
</style>
""", unsafe_allow_html=True)


# =========================================
# HERO
# =========================================

st.markdown(
    '<div class="hero-wrap"><span class="hero-tag">● Plataforma Operacional</span></div>',
    unsafe_allow_html=True
)

# Logo com glow — usando colunas pra centralizar e limitar o tamanho
imagem = Path("assets/home.png")
if imagem.exists():
    st.markdown('<div class="hero-logo-glow">', unsafe_allow_html=True)
    col_l, col_logo, col_r = st.columns([2, 1, 2])
    with col_logo:
        st.image(str(imagem), use_container_width=True)
    st.markdown('</div>', unsafe_allow_html=True)

# Título e subtítulo
st.markdown(f"""
<div style="text-align:center;">
    <div class="hero-title">Horizon CRM</div>
    <div class="hero-subtitle">
        CRM para controle de seu torritório. Domine seus clientes, organize seu funil e expanda seus horizontes!
    </div>
    <div class="hero-meta">v1.0  •  {datetime.now().strftime('%d.%m.%Y')}</div>
</div>
""", unsafe_allow_html=True)


# =========================================
# GRID DE NAVEGAÇÃO
# =========================================

st.markdown('<div class="nav-grid-label">Módulos</div>', unsafe_allow_html=True)

modulos = [
    ("🗺️",  "Mapa",      "Visualização geoespacial dos clientes da carteira.",        "pages/mapa.py"),
    ("📋",  "Kanban",    "Funil de vendas com etapas e checklist de qualificação.",   "pages/kanban.py"),
    ("📅",  "Agenda",    "Calendário operacional com atividades e sugestões.",         "pages/agenda.py"),
    ("📊",  "Dashboard", "Indicadores táticos de carteira, atividades e conversão.",   "pages/dashboard.py"),
    ("👥",  "Clientes",  "Base completa de clientes cadastrados na plataforma.",       "pages/clientes.py"),
]

cols = st.columns(5)

for col, (icone, titulo, desc, rota) in zip(cols, modulos):
    with col:
        st.markdown(f"""
        <div class="nav-card">
            <div>
                <div class="nav-icon">{icone}</div>
                <div class="nav-card-title">{titulo}</div>
                <div class="nav-card-desc">{desc}</div>
            </div>
            <div class="nav-card-arrow">→</div>
        </div>
        """, unsafe_allow_html=True)

        st.markdown('<div class="nav-button-wrap">', unsafe_allow_html=True)
        if st.button(f"Acessar {titulo}", key=f"btn_{titulo}", width="stretch"):
            st.switch_page(rota)
        st.markdown('</div>', unsafe_allow_html=True)


# =========================================
# RODAPÉ
# =========================================

st.markdown("""
<div style="
    text-align: center;
    margin-top: 80px;
    padding-top: 24px;
    border-top: 1px solid var(--border);
    color: var(--text-4);
    font-size: 11px;
    letter-spacing: 0.5px;
">
    HorizonCRM &copy; 2026  •  Controle seu horizonte, domine seus clientes e expanda seu território!
</div>
""", unsafe_allow_html=True)