import streamlit as st

st.set_page_config(
    page_title="GeoCRM",
    page_icon="🌎",
    layout="wide",
    initial_sidebar_state="expanded"
)

st.markdown("""

<style>

.stApp {
    background: #0B1020;
    color: #F8FAFC;
}

#MainMenu {
    visibility: hidden;
}

footer {
    visibility: hidden;
}

header {
    visibility: hidden;
}

</style>

""", unsafe_allow_html=True)

st.switch_page("pages/mapa.py")