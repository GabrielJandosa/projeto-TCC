import streamlit as st
from pathlib import Path

st.set_page_config(
    page_title="GeoCRM",
    page_icon="🌎",
    layout="wide",
    initial_sidebar_state="expanded"
)

# =========================================
# LOGO NA BARRA LATERAL
# =========================================

logo_path = Path("assets/home.png")

if logo_path.exists():
    st.logo(str(logo_path), size="large")


# =========================================
# CSS
# =========================================

st.markdown("""
<style>

.stApp {
    background: radial-gradient(circle at top, #172033 0%, #0B1020 45%, #070B16 100%);
    color: #F8FAFC;
}

#MainMenu {
    visibility: hidden;
}

footer {
    visibility: hidden;
}

[data-testid="stSidebar"] {
    background-color: #111827;
    border-right: 1px solid rgba(255,255,255,0.06);
}

.stButton > button {
    background: #2563EB;
    color: white;
    border-radius: 14px;
    border: none;
    height: 48px;
    font-weight: 700;
}

.stButton > button:hover {
    background: #1D4ED8;
}

.home-card {
    background: rgba(17, 24, 39, 0.82);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 28px;
    padding: 34px;
    box-shadow: 0 25px 70px rgba(0,0,0,0.35);
}

.home-title {
    text-align: center;
    font-size: 20px;
    color: #CBD5E1;
    margin-top: 18px;
}

</style>
""", unsafe_allow_html=True)


# =========================================
# TEXTO GRANDE NA SIDEBAR
# =========================================

st.sidebar.markdown("""
<div style="
    margin-top: 40px;
    padding: 20px 10px;
    border-top: 1px solid rgba(255,255,255,0.08);
">
    <div style="
        color: white;
        font-size: 42px;
        font-weight: 800;
        line-height: 0.9;
        letter-spacing: -1px;
    ">
        GEO<br>CRM
    </div>
                
</div>
""", unsafe_allow_html=True)


# =========================================
# TELA INICIAL
# =========================================

st.markdown("<br><br>", unsafe_allow_html=True)

col_esq, col_centro, col_dir = st.columns([1, 2, 1])

with col_centro:

    st.markdown('<div class="home-card">', unsafe_allow_html=True)

    imagem = Path("assets/home.png")

    if imagem.exists():
        st.image(str(imagem), use_container_width=True)
    else:
        st.warning("Coloque sua imagem em: assets/home.png")

    st.markdown(
        '<div class="home-title">Plataforma Geoespacial de Inteligência Comercial</div>',
        unsafe_allow_html=True
    )

    st.markdown('</div>', unsafe_allow_html=True)


# =========================================
# BOTÕES DE ACESSO
# =========================================

st.markdown("<br>", unsafe_allow_html=True)

col1, col2, col3, col4, col5 = st.columns(5)

with col1:
    if st.button("Mapa", width="stretch"):
        st.switch_page("pages/mapa.py")

with col2:
    if st.button("Kanban", width="stretch"):
        st.switch_page("pages/kanban.py")

with col3:
    if st.button("Agenda", width="stretch"):
        st.switch_page("pages/agenda.py")

with col4:
    if st.button("Dashboard", width="stretch"):
        st.switch_page("pages/dashboard.py")

with col5:
    if st.button("Clientes", width="stretch"):
        st.switch_page("pages/clientes.py")