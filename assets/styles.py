import streamlit as st

_CSS = """
<style>

/* ── FONTES ─────────────────────────────────────── */

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500&display=swap');

/* ── VARIÁVEIS ──────────────────────────────────── */

:root {
    /* Backgrounds — escala mais escura, com profundidade */
    --bg:           #07090F;
    --bg-grad:      radial-gradient(ellipse at top, #0E1424 0%, #07090F 60%);
    --surface:      #0F1525;
    --surface-2:    #161D33;
    --surface-3:    #1E2641;
    --surface-hi:   #242E4D;

    /* Borders */
    --border:       rgba(148, 163, 184, 0.08);
    --border-md:    rgba(148, 163, 184, 0.16);
    --border-hi:    rgba(148, 163, 184, 0.28);

    /* Accent — azul/índigo com glow */
    --accent:       #4F7DFF;
    --accent-2:     #6366F1;
    --accent-dark:  #3B5FE0;
    --accent-sub:   rgba(79, 125, 255, 0.10);
    --accent-glow:  rgba(79, 125, 255, 0.30);

    /* Texto */
    --text-1:       #F8FAFC;
    --text-2:       #B4BDD0;
    --text-3:       #7682A0;
    --text-4:       #4B5571;

    /* Status */
    --success:      #10D9A0;
    --success-sub:  rgba(16, 217, 160, 0.12);
    --warning:      #F5B544;
    --warning-sub:  rgba(245, 181, 68, 0.12);
    --danger:       #FB6B6B;
    --danger-sub:   rgba(251, 107, 107, 0.12);
    --info:         #4F7DFF;
    --info-sub:     rgba(79, 125, 255, 0.12);

    /* Cores por etapa do funil */
    --etapa-frio:   #4F7DFF;
    --etapa-morno:  #F5B544;
    --etapa-quente: #FB6B6B;
    --etapa-ganhou: #10D9A0;
    --etapa-perdeu: #64748B;

    /* Raios */
    --r-xs:  6px;
    --r-sm:  10px;
    --r-md:  14px;
    --r-lg:  18px;
    --r-xl:  24px;

    /* Sombras */
    --sh-sm: 0 1px 3px rgba(0,0,0,.30), 0 1px 2px rgba(0,0,0,.20);
    --sh-md: 0 4px 12px rgba(0,0,0,.35), 0 2px 4px rgba(0,0,0,.20);
    --sh-lg: 0 12px 32px rgba(0,0,0,.50), 0 4px 12px rgba(0,0,0,.30);
    --sh-glow: 0 0 0 1px var(--accent-glow), 0 4px 20px var(--accent-glow);
}

/* ── RESET ──────────────────────────────────────── */

*, *::before, *::after {
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif !important;
    box-sizing: border-box;
}

/* Ícones Material Symbols — manter fonte correta */
[data-testid="stIconMaterial"],
span[data-testid="stIconMaterial"],
.material-symbols-outlined,
.material-symbols-rounded,
.material-symbols-sharp,
.material-icons {
    font-family: 'Material Symbols Outlined', 'Material Symbols Rounded', 'Material Icons' !important;
    font-weight: normal !important;
    font-style: normal !important;
    font-size: 20px;
    line-height: 1;
    letter-spacing: normal;
    text-transform: none;
    display: inline-block;
    white-space: nowrap;
    word-wrap: normal;
    direction: ltr;
    -webkit-font-feature-settings: 'liga';
    -webkit-font-smoothing: antialiased;
    font-feature-settings: 'liga';
}

::selection {
    background: var(--accent-glow);
    color: var(--text-1);
}

/* Scrollbar */
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
    background: var(--surface-3);
    border-radius: 999px;
    border: 2px solid transparent;
    background-clip: padding-box;
}
::-webkit-scrollbar-thumb:hover { background: var(--surface-hi); background-clip: padding-box; border: 2px solid transparent; }

/* ── APP BASE ───────────────────────────────────── */

.stApp {
    background: var(--bg);
    background-image: var(--bg-grad);
    color: var(--text-1);
    min-height: 100vh;
}

header[data-testid="stHeader"] {
    background: rgba(7, 9, 15, 0.7);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
}

.block-container {
    padding-top: 2.5rem !important;
    max-width: 1500px;
}

/* ── SIDEBAR ════════════════════════════════════════ */

/* Container base — gradiente vertical com leve textura */
section[data-testid="stSidebar"] {
    background:
        radial-gradient(ellipse 80% 50% at 50% 0%, rgba(79,125,255,0.08) 0%, transparent 60%),
        linear-gradient(180deg, #0A0F1E 0%, #070A14 100%);
    border-right: 1px solid var(--border);
    box-shadow: inset -1px 0 0 rgba(255,255,255,0.02);
    min-width: 280px !important;
}

/* Padding interno */
section[data-testid="stSidebar"] > div {
    padding-top: 1.2rem;
    padding-left: 0.8rem;
    padding-right: 0.8rem;
}

/* Botão de collapse/expand */
section[data-testid="stSidebar"] button[kind="header"],
[data-testid="stSidebarCollapseButton"] button {
    background: var(--surface-2) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-xs) !important;
    color: var(--text-2) !important;
    transition: all 0.18s ease !important;
}

section[data-testid="stSidebar"] button[kind="header"]:hover,
[data-testid="stSidebarCollapseButton"] button:hover {
    background: var(--accent-sub) !important;
    border-color: var(--accent-glow) !important;
    color: var(--accent) !important;
}

/* ── Navegação entre páginas ──────────────────────── */

[data-testid="stSidebarNav"] {
    padding: 4px 0 12px 0;
    margin-bottom: 8px;
    border-bottom: 1px solid var(--border);
}

[data-testid="stSidebarNav"] ul {
    padding: 0;
    margin: 0;
    gap: 2px;
    display: flex;
    flex-direction: column;
}

[data-testid="stSidebarNav"] li {
    list-style: none;
    margin: 0 !important;
}

[data-testid="stSidebarNav"] a {
    display: flex !important;
    align-items: center;
    padding: 9px 12px !important;
    border-radius: var(--r-xs) !important;
    color: var(--text-3) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    text-decoration: none !important;
    border-left: 2px solid transparent;
    transition: all 0.15s ease !important;
}

[data-testid="stSidebarNav"] a:hover {
    background: var(--surface-2) !important;
    color: var(--text-1) !important;
    border-left-color: var(--accent-glow);
}

/* Link da página ativa */
[data-testid="stSidebarNav"] a[aria-current="page"],
[data-testid="stSidebarNav"] a.active {
    background: linear-gradient(90deg, var(--accent-sub) 0%, transparent 100%) !important;
    color: var(--text-1) !important;
    font-weight: 600 !important;
    border-left-color: var(--accent) !important;
    box-shadow: inset 0 0 0 1px var(--accent-glow);
}

[data-testid="stSidebarNav"] a span {
    color: inherit !important;
    font-size: 13px !important;
}

/* Botões dentro da sidebar */
section[data-testid="stSidebar"] .stButton > button {
    background: var(--surface-2) !important;
    border: 1px solid var(--border-md) !important;
    color: var(--text-2) !important;
    box-shadow: none !important;
    font-weight: 500 !important;
    font-size: 12.5px !important;
    height: 36px !important;
    border-radius: var(--r-xs) !important;
}

section[data-testid="stSidebar"] .stButton > button:hover {
    background: var(--surface-3) !important;
    border-color: var(--accent-glow) !important;
    color: var(--text-1) !important;
    transform: none !important;
    box-shadow: 0 2px 8px rgba(0,0,0,.25) !important;
}

/* Submit do formulário em destaque */
section[data-testid="stSidebar"] [data-testid="stFormSubmitButton"] > button {
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%) !important;
    border: none !important;
    color: #fff !important;
    box-shadow: 0 2px 12px var(--accent-glow) !important;
    font-weight: 600 !important;
    height: 40px !important;
}

section[data-testid="stSidebar"] [data-testid="stFormSubmitButton"] > button:hover {
    box-shadow: 0 4px 22px var(--accent-glow) !important;
    transform: translateY(-1px) !important;
}

/* Inputs dentro da sidebar — mais compactos */
section[data-testid="stSidebar"] .stTextInput input,
section[data-testid="stSidebar"] .stNumberInput input,
section[data-testid="stSidebar"] .stTextArea textarea,
section[data-testid="stSidebar"] .stDateInput input,
section[data-testid="stSidebar"] .stTimeInput input {
    background: rgba(255,255,255,0.025) !important;
    border: 1px solid var(--border) !important;
    font-size: 12.5px !important;
    padding: 8px 10px !important;
}

section[data-testid="stSidebar"] .stTextInput input:focus,
section[data-testid="stSidebar"] .stTextArea textarea:focus {
    background: var(--surface-2) !important;
    border-color: var(--accent) !important;
}

section[data-testid="stSidebar"] .stSelectbox > div > div {
    background: rgba(255,255,255,0.025) !important;
    border: 1px solid var(--border) !important;
}

/* Labels mais sutis na sidebar */
section[data-testid="stSidebar"] [data-testid="stTextInput"] label,
section[data-testid="stSidebar"] [data-testid="stTextArea"] label,
section[data-testid="stSidebar"] [data-testid="stNumberInput"] label,
section[data-testid="stSidebar"] [data-testid="stSelectbox"] label,
section[data-testid="stSidebar"] [data-testid="stDateInput"] label {
    font-size: 10.5px !important;
    color: var(--text-4) !important;
    letter-spacing: 0.8px !important;
    margin-bottom: 3px !important;
}

/* Form dentro da sidebar — fundo neutro */
section[data-testid="stSidebar"] [data-testid="stForm"] {
    background: rgba(255,255,255,0.015);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    padding: 14px;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.02);
}

/* Divisor (---) na sidebar */
section[data-testid="stSidebar"] hr {
    margin: 18px 0 !important;
    border-top-color: var(--border) !important;
}

/* Subheaders dentro da sidebar */
section[data-testid="stSidebar"] [data-testid="stHeading"] {
    margin-top: 8px;
}

/* st.logo — espaço melhor */
section[data-testid="stSidebar"] [data-testid="stLogo"] {
    padding: 12px 6px 6px 6px;
    margin-bottom: 8px;
}

/* Caption na sidebar */
section[data-testid="stSidebar"] [data-testid="stCaptionContainer"] p {
    font-size: 11.5px !important;
    color: var(--text-4) !important;
}

/* Scrollbar específica da sidebar */
section[data-testid="stSidebar"] ::-webkit-scrollbar {
    width: 6px;
}
section[data-testid="stSidebar"] ::-webkit-scrollbar-thumb {
    background: var(--surface-2);
    border: 1px solid transparent;
}

section[data-testid="stSidebar"] h1,
section[data-testid="stSidebar"] h2,
section[data-testid="stSidebar"] h3 {
    color: var(--text-1) !important;
    font-size: 13px !important;
    font-weight: 700 !important;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    color: var(--text-3) !important;
    margin-bottom: 12px !important;
}

/* ── TIPOGRAFIA ─────────────────────────────────── */

h1 {
    color: var(--text-1) !important;
    font-size: 28px !important;
    font-weight: 800 !important;
    letter-spacing: -0.8px !important;
    line-height: 1.2 !important;
    margin-bottom: 4px !important;
    background: linear-gradient(135deg, #F8FAFC 0%, #B4BDD0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}

h2 {
    color: var(--text-1) !important;
    font-size: 20px !important;
    font-weight: 700 !important;
    letter-spacing: -0.3px !important;
}

h3 {
    color: var(--text-1) !important;
    font-size: 16px !important;
    font-weight: 600 !important;
    letter-spacing: -0.1px !important;
}

h4, h5, h6 {
    color: var(--text-2) !important;
    font-weight: 600 !important;
}

p, span, label {
    color: var(--text-2);
    font-size: 14px;
    line-height: 1.6;
}

strong, b {
    color: var(--text-1) !important;
    font-weight: 600 !important;
}

[data-testid="stCaptionContainer"] p,
[data-testid="stCaption"] {
    color: var(--text-3) !important;
    font-size: 13px !important;
    font-weight: 400 !important;
    margin-top: -2px;
}

code {
    font-family: 'JetBrains Mono', monospace !important;
    background: var(--surface-2);
    color: var(--accent);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 12px;
}

/* ── BOTÕES ─────────────────────────────────────── */

.stButton > button {
    background: var(--surface-2);
    color: var(--text-1);
    border: 1px solid var(--border-md);
    border-radius: var(--r-xs);
    height: 38px;
    padding: 0 16px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.1px;
    transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: var(--sh-sm);
    cursor: pointer;
}

.stButton > button:hover {
    background: var(--surface-3);
    border-color: var(--border-hi);
    transform: translateY(-1px);
    box-shadow: var(--sh-md);
}

.stButton > button:active {
    transform: translateY(0);
    box-shadow: var(--sh-sm);
}

.stButton > button:disabled {
    background: var(--surface) !important;
    color: var(--text-3) !important;
    border: 1px solid var(--border) !important;
    box-shadow: none !important;
    transform: none !important;
    opacity: 1 !important;
    font-weight: 700 !important;
    font-size: 12px !important;
    letter-spacing: 0.4px !important;
    text-transform: uppercase !important;
}

button[kind="primary"], button[data-testid="baseButton-primary"] {
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%) !important;
    color: #fff !important;
    border: none !important;
    box-shadow: 0 2px 10px var(--accent-glow) !important;
}

button[kind="primary"]:hover, button[data-testid="baseButton-primary"]:hover {
    box-shadow: 0 4px 18px var(--accent-glow) !important;
    transform: translateY(-1px) !important;
}

.stDownloadButton > button {
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%);
    color: #fff;
    border: none;
    border-radius: var(--r-xs);
    height: 38px;
    font-size: 13px;
    font-weight: 600;
    box-shadow: 0 2px 10px var(--accent-glow);
    transition: all 0.18s cubic-bezier(0.4, 0, 0.2, 1);
}

.stDownloadButton > button:hover {
    box-shadow: 0 4px 18px var(--accent-glow);
    transform: translateY(-1px);
}

/* ── INPUTS ─────────────────────────────────────── */

.stTextInput > div > div > input,
.stTextArea textarea,
.stNumberInput input {
    background: var(--surface-2) !important;
    color: var(--text-1) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-xs) !important;
    font-size: 13px !important;
    transition: all 0.18s ease;
    padding: 9px 12px !important;
}

.stTextInput > div > div > input:hover,
.stTextArea textarea:hover,
.stNumberInput input:hover {
    border-color: var(--border-hi) !important;
}

.stTextInput > div > div > input:focus,
.stTextArea textarea:focus,
.stNumberInput input:focus {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 3px var(--accent-sub) !important;
    outline: none !important;
}

.stTextInput > div > div > input::placeholder,
.stTextArea textarea::placeholder {
    color: var(--text-4) !important;
}

[data-testid="stTextInput"] label,
[data-testid="stTextArea"] label,
[data-testid="stNumberInput"] label,
[data-testid="stSelectbox"] label,
[data-testid="stDateInput"] label,
[data-testid="stTimeInput"] label {
    color: var(--text-3) !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    letter-spacing: 0.6px !important;
    text-transform: uppercase !important;
    margin-bottom: 6px !important;
}

/* ── SELECTBOX ──────────────────────────────────── */

.stSelectbox > div > div {
    background: var(--surface-2) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-xs) !important;
    transition: border-color 0.18s ease;
}

.stSelectbox > div > div:hover {
    border-color: var(--border-hi) !important;
}

.stSelectbox * {
    color: var(--text-1) !important;
    font-size: 13px !important;
}

[data-baseweb="popover"] {
    background: var(--surface-3) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-md) !important;
    box-shadow: var(--sh-lg) !important;
}

[data-baseweb="menu"] li {
    font-size: 13px !important;
    color: var(--text-2) !important;
    border-radius: var(--r-xs);
    margin: 2px 4px;
    padding: 8px 10px !important;
}

[data-baseweb="menu"] li:hover {
    background: var(--accent-sub) !important;
    color: var(--text-1) !important;
}

/* ── MÉTRICAS ───────────────────────────────────── */

div[data-testid="metric-container"] {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    padding: 18px 20px;
    box-shadow: var(--sh-sm);
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
}

div[data-testid="metric-container"]::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, var(--accent) 0%, var(--accent-2) 100%);
    opacity: 0.7;
}

div[data-testid="metric-container"]:hover {
    box-shadow: var(--sh-md);
    border-color: var(--border-md);
    transform: translateY(-1px);
}

div[data-testid="metric-container"] [data-testid="stMetricLabel"] p {
    color: var(--text-3) !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    letter-spacing: 1.2px !important;
}

div[data-testid="metric-container"] [data-testid="stMetricValue"] {
    color: var(--text-1) !important;
    font-size: 28px !important;
    font-weight: 800 !important;
    letter-spacing: -0.5px !important;
    margin-top: 4px;
}

div[data-testid="metric-container"] [data-testid="stMetricDelta"] {
    font-size: 12px !important;
    font-weight: 500 !important;
}

/* ── DATAFRAME ──────────────────────────────────── */

[data-testid="stDataFrame"] {
    border-radius: var(--r-md);
    overflow: hidden;
    border: 1px solid var(--border);
    box-shadow: var(--sh-sm);
    background: var(--surface);
}

[data-testid="stDataFrame"] iframe {
    border-radius: 0 !important;
    border: none !important;
    box-shadow: none !important;
}

/* ── CONTAINERS (border=True) ───────────────────── */

div[data-testid="stVerticalBlockBorderWrapper"] {
    background: var(--surface);
    border-radius: var(--r-md) !important;
    border: 1px solid var(--border) !important;
    box-shadow: var(--sh-sm);
    transition: all 0.2s ease;
    padding: 4px;
}

div[data-testid="stVerticalBlockBorderWrapper"]:hover {
    box-shadow: var(--sh-md);
    border-color: var(--border-md);
}

div[data-testid="stVerticalBlockBorderWrapper"] p,
div[data-testid="stVerticalBlockBorderWrapper"] span,
div[data-testid="stVerticalBlockBorderWrapper"] label {
    color: var(--text-2) !important;
}

/* ── PROGRESS BAR ───────────────────────────────── */

div[data-testid="stProgressBar"] > div {
    background: var(--surface-2);
    border-radius: 999px;
    height: 6px;
    overflow: hidden;
}

div[data-testid="stProgressBar"] > div > div {
    background: linear-gradient(90deg, var(--accent) 0%, var(--accent-2) 100%);
    border-radius: 999px;
    box-shadow: 0 0 8px var(--accent-glow);
}

/* ── TABS ───────────────────────────────────────── */

[data-testid="stTabs"] [data-baseweb="tab-list"] {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-sm);
    gap: 2px;
    padding: 4px;
}

[data-testid="stTabs"] [data-baseweb="tab"] {
    background: transparent;
    color: var(--text-3);
    border-radius: var(--r-xs);
    font-weight: 500;
    font-size: 13px;
    padding: 8px 16px;
    transition: all 0.15s ease;
}

[data-testid="stTabs"] [data-baseweb="tab"]:hover {
    color: var(--text-1) !important;
    background: var(--surface-2) !important;
}

[data-testid="stTabs"] [aria-selected="true"] {
    background: linear-gradient(135deg, var(--accent-sub) 0%, rgba(99, 102, 241, 0.12) 100%) !important;
    color: var(--text-1) !important;
    font-weight: 600 !important;
    box-shadow: inset 0 0 0 1px var(--accent-glow);
}

[data-testid="stTabs"] [data-baseweb="tab-highlight"] {
    display: none;
}

/* ── EXPANDER ───────────────────────────────────── */

details[data-testid="stExpander"] {
    background: var(--surface);
    border: 1px solid var(--border) !important;
    border-radius: var(--r-md);
    transition: border-color 0.18s ease;
}

details[data-testid="stExpander"]:hover {
    border-color: var(--border-md) !important;
}

details[data-testid="stExpander"] summary {
    color: var(--text-1) !important;
    font-weight: 600;
    font-size: 13px;
}

/* ── ALERTS ─────────────────────────────────────── */

[data-testid="stAlert"] {
    border-radius: var(--r-sm);
    font-size: 13px;
    border: 1px solid var(--border-md);
    background: var(--surface) !important;
    padding: 12px 16px !important;
}

[data-testid="stAlert"] svg {
    width: 18px;
    height: 18px;
}

/* ── CHECKBOX ───────────────────────────────────── */

[data-testid="stCheckbox"] span {
    color: var(--text-2) !important;
    font-size: 13px !important;
}

[data-testid="stCheckbox"] > label > div:first-child {
    background: var(--surface-2) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: 4px !important;
    transition: all 0.15s ease;
}

[data-testid="stCheckbox"] > label > div:first-child:hover {
    border-color: var(--accent) !important;
}

/* ── DATE / TIME INPUT ──────────────────────────── */

[data-testid="stDateInput"] input,
[data-testid="stTimeInput"] input {
    background: var(--surface-2) !important;
    color: var(--text-1) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-xs) !important;
    font-size: 13px !important;
    padding: 9px 12px !important;
}

/* ── FORM ───────────────────────────────────────── */

[data-testid="stForm"] {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 16px;
    box-shadow: var(--sh-sm);
}

/* ── DIVISOR ────────────────────────────────────── */

hr {
    border: none;
    border-top: 1px solid var(--border);
    margin: 28px 0;
}

/* ── IFRAME (folium) ────────────────────────────── */

iframe {
    border-radius: var(--r-md) !important;
    border: 1px solid var(--border) !important;
    box-shadow: var(--sh-md) !important;
}

[data-testid="stDataFrame"] iframe {
    border-radius: 0 !important;
    border: none !important;
    box-shadow: none !important;
}

/* ── NÚMERO INPUT ───────────────────────────────── */

[data-testid="stNumberInput"] > div {
    border-radius: var(--r-xs) !important;
    overflow: hidden;
}

/* ── CLASSES CUSTOMIZADAS ───────────────────────── */

/* Título principal das páginas */
.main-title {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.8px;
    background: linear-gradient(135deg, #F8FAFC 0%, #94A3B8 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 4px;
    line-height: 1.15;
}

.main-subtitle {
    font-size: 14px;
    color: var(--text-3);
    margin-bottom: 28px;
    font-weight: 400;
}

/* Label de seção */
.section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    color: var(--text-3);
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border);
}

/* Card glass */
.glass-card {
    background: linear-gradient(135deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 100%), var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 24px;
    box-shadow: var(--sh-md);
    backdrop-filter: blur(8px);
}

/* Cards KPI (dashboard) */
.card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 22px 24px;
    min-height: 140px;
    box-shadow: var(--sh-sm);
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
}

.card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 3px;
    height: 100%;
    background: var(--accent);
    opacity: 0.9;
}

.card:hover {
    box-shadow: var(--sh-md);
    border-color: var(--border-md);
    transform: translateY(-2px);
}

.card-small {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    padding: 16px 20px;
    min-height: 100px;
    box-shadow: var(--sh-sm);
    transition: all 0.2s ease;
    position: relative;
    overflow: hidden;
}

.card-small::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 3px;
    height: 100%;
    background: var(--accent);
    opacity: 0.9;
}

.card-small:hover {
    box-shadow: var(--sh-md);
    border-color: var(--border-md);
    transform: translateY(-1px);
}

.card-title {
    font-size: 11px;
    color: var(--text-3);
    text-transform: uppercase;
    letter-spacing: 1.2px;
    font-weight: 700;
    margin-bottom: 10px;
}

.card-value {
    font-size: 30px;
    font-weight: 800;
    color: var(--text-1);
    line-height: 1.1;
    letter-spacing: -0.6px;
}

.card-sub {
    margin-top: 8px;
    color: var(--text-3);
    font-size: 12px;
    font-weight: 400;
}

.card-success::before { background: var(--success); box-shadow: 0 0 12px var(--success-sub); }
.card-warning::before { background: var(--warning); box-shadow: 0 0 12px var(--warning-sub); }
.card-danger::before  { background: var(--danger);  box-shadow: 0 0 12px var(--danger-sub); }
.card-info::before    { background: var(--accent);  box-shadow: 0 0 12px var(--accent-glow); }

/* Section card */
.section-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 24px;
    margin-top: 16px;
    box-shadow: var(--sh-sm);
    transition: border-color 0.2s ease;
}

.section-card:hover {
    border-color: var(--border-md);
}

.section-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--text-1);
    margin-bottom: 18px;
    letter-spacing: 0.2px;
    text-transform: uppercase;
    font-size: 11px;
    letter-spacing: 1.4px;
    color: var(--text-3);
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border);
}

/* Feedback */
.feedback-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--text-1);
    margin-bottom: 6px;
    letter-spacing: -0.1px;
}

.feedback-text {
    color: var(--text-2);
    font-size: 12.5px;
    line-height: 1.55;
}

/* Card agenda */
.agenda-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-md);
    padding: 16px 18px;
    margin-bottom: 10px;
    transition: all 0.18s ease;
    font-size: 13px;
}

.agenda-card:hover {
    border-color: var(--border-md);
    box-shadow: var(--sh-sm);
    transform: translateX(2px);
}

/* Painel cliente (mapa) */
.client-panel {
    background: linear-gradient(135deg, var(--surface-2) 0%, var(--surface) 100%);
    border-radius: var(--r-sm);
    padding: 12px 16px;
    border: 1px solid var(--border-md);
    text-align: center;
    font-weight: 700;
    color: var(--text-3);
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 1.4px;
    margin-bottom: 16px;
}

/* Card home/login */
.home-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-xl);
    padding: 40px;
    box-shadow: var(--sh-lg);
}

.home-title {
    text-align: center;
    font-size: 15px;
    color: var(--text-3);
    margin-top: 20px;
    font-weight: 400;
}

/* ── KANBAN — destaque por etapa ────────────────── */

/* Header das colunas (botões "disabled" usados como título) */
.stButton > button:disabled[kind="secondary"] {
    border-radius: var(--r-md) !important;
    padding: 12px 14px !important;
    font-size: 12px !important;
    letter-spacing: 1px !important;
}

/* Cards do Kanban (containers com border) — destaque sutil */
div[data-testid="stVerticalBlockBorderWrapper"]:has(.stMarkdown strong) {
    transition: all 0.2s ease;
}

div[data-testid="stVerticalBlockBorderWrapper"]:has(.stMarkdown strong):hover {
    border-color: var(--accent-glow) !important;
    box-shadow: 0 4px 16px rgba(0,0,0,.4), 0 0 0 1px var(--accent-glow) !important;
}

/* ── DIALOG / MODAL ─────────────────────────────── */

div[role="dialog"] {
    background: var(--surface) !important;
    border: 1px solid var(--border-md) !important;
    border-radius: var(--r-lg) !important;
    box-shadow: var(--sh-lg) !important;
}

/* ── BADGES (etapas) ────────────────────────────── */

.badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
}

.badge-frio   { background: rgba(79,125,255,.12);  color: #93B3FF; border: 1px solid rgba(79,125,255,.25); }
.badge-morno  { background: rgba(245,181,68,.12);  color: #F8CB75; border: 1px solid rgba(245,181,68,.25); }
.badge-quente { background: rgba(251,107,107,.12); color: #FF9494; border: 1px solid rgba(251,107,107,.25); }
.badge-ganhou { background: rgba(16,217,160,.12);  color: #5EE5BD; border: 1px solid rgba(16,217,160,.25); }
.badge-perdeu { background: rgba(100,116,139,.15); color: #94A3B8; border: 1px solid rgba(100,116,139,.30); }

/* ── ESCONDER UI STREAMLIT ──────────────────────── */

#MainMenu { visibility: hidden; }
footer    { visibility: hidden; }
[data-testid="stDecoration"] { display: none; }

</style>
"""


def aplicar_css():
    st.markdown(_CSS, unsafe_allow_html=True)