import { useState, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from "react-leaflet";
import { Plus, Dices, CalendarCheck, Search, X, Route, Navigation, Trash2 } from "lucide-react";
import {
  buscarClientes,
  buscarUsuarios,
  buscarOportunidades,
  ETAPAS,
  COR_ETAPA,
} from "../services/clienteService";
import { gerarSugestaoAleatoria, montarPrefillSugestao } from "../services/sugestaoService";
import { gerarRotaGoogleMaps, MAX_PARADAS_ROTA } from "../services/geoService";
import { criarPinIcon } from "../components/pinIcon";
import FiltrosClientes from "../components/FiltrosClientes";
import CardCliente from "../components/CardCliente";
import ModalCadastroCliente from "../components/ModalCadastroCliente";
import ModalEditarClienteCompleto from "../components/ModalEditarClienteCompleto";
import Badge from "../components/Badge";

const CENTRO_PADRAO = [-20.8113, -49.3758];

// Controla o mapa de fora: quando 'alvo' muda, voa até ele.
function ControladorMapa({ alvo }) {
  const map = useMap();
  const ultimoAlvo = useRef(null);
  if (alvo && alvo !== ultimoAlvo.current) {
    ultimoAlvo.current = alvo;
    map.flyTo([alvo.lat, alvo.lng], 16, { duration: 1.2 });
  }
  return null;
}

export default function Mapa() {
  const navigate = useNavigate();
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [selecionado, setSelecionado] = useState(null);
  const [editando, setEditando] = useState(null);
  const [modalCadastro, setModalCadastro] = useState(false);
  const [busca, setBusca] = useState("");
  const [alvoMapa, setAlvoMapa] = useState(null);

  // Modo rota: seleção de até MAX_PARADAS_ROTA clientes para montar rota no Google Maps
  const [modoRota, setModoRota] = useState(false);
  const [paradas, setParadas] = useState([]); // array de ids na ordem de visita

  const todosClientes = buscarClientes();
  const usuarios = buscarUsuarios();
  const mercado = buscarOportunidades();

  const [filtroSegmento, setFiltroSegmento] = useState("Todos");
  const [filtroOportunidade, setFiltroOportunidade] = useState("Todos");
  const [filtroEtapa, setFiltroEtapa] = useState("Todos");
  const [filtroResponsavel, setFiltroResponsavel] = useState("Todos");

  const segmentos = [...new Set(todosClientes.map((c) => c.segmento).filter(Boolean))].sort();
  const oportunidades = [...new Set(mercado.map((m) => m.oportunidade))].sort();

  const clientes = useMemo(() => {
    return todosClientes.filter((c) => {
      if (filtroSegmento !== "Todos" && c.segmento !== filtroSegmento) return false;
      if (filtroEtapa !== "Todos" && c.etapa !== filtroEtapa) return false;
      if (filtroResponsavel !== "Todos" && String(c.responsavel_id) !== String(filtroResponsavel)) return false;
      if (filtroOportunidade !== "Todos") {
        const validos = mercado.filter((m) => m.oportunidade === filtroOportunidade).map((m) => m.grupo);
        if (!validos.includes(c.segmento)) return false;
      }
      return true;
    });
  }, [todosClientes, mercado, filtroSegmento, filtroEtapa, filtroResponsavel, filtroOportunidade]);

  const comCoordenadas = clientes.filter((c) => c.lat != null && c.lng != null);
  const clienteSel = selecionado ? todosClientes.find((c) => c.id === selecionado) : null;

  // Sugestão de próximas atividades (abaixo do mapa)
  const [sugestao, setSugestao] = useState(() => gerarSugestaoAleatoria(todosClientes));

  // ── Rota ──
  const paradasClientes = paradas.map((id) => todosClientes.find((c) => c.id === id)).filter(Boolean);

  function togglePinRota(cliente) {
    setParadas((atual) => {
      if (atual.includes(cliente.id)) return atual.filter((id) => id !== cliente.id);
      if (atual.length >= MAX_PARADAS_ROTA) return atual; // trava no máximo
      return [...atual, cliente.id];
    });
  }

  function removerParada(id) {
    setParadas((atual) => atual.filter((x) => x !== id));
  }

  function limparRota() {
    setParadas([]);
  }

  function abrirRota() {
    const link = gerarRotaGoogleMaps(paradasClientes);
    if (link) window.open(link, "_blank", "noopener");
  }

  function clicarPin(cliente) {
    if (modoRota) togglePinRota(cliente);
    else setSelecionado(cliente.id);
  }

  function sairDoModoRota() {
    setModoRota(false);
    setParadas([]);
  }

  return (
    <div className="tela-mapa">
      <h1 className="page-title">Horizon CRM</h1>
      <p className="page-caption">Mapa comercial — clique num cliente para ver o card completo.</p>

      {/* Filtros acima do mapa */}
      <FiltrosClientes
        segmentos={segmentos} oportunidades={oportunidades} usuarios={usuarios}
        filtroSegmento={filtroSegmento} setFiltroSegmento={setFiltroSegmento}
        filtroOportunidade={filtroOportunidade} setFiltroOportunidade={setFiltroOportunidade}
        filtroEtapa={filtroEtapa} setFiltroEtapa={setFiltroEtapa}
        filtroResponsavel={filtroResponsavel} setFiltroResponsavel={setFiltroResponsavel}
      />

      {/* Barra de ação: montar rota */}
      <div className="rota-barra">
        {!modoRota ? (
          <button className="ghost" onClick={() => setModoRota(true)}>
            <Route size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Montar rota
          </button>
        ) : (
          <div className="rota-ativa">
            <span className="rota-info">
              <Route size={15} /> Modo rota — toque nos clientes no mapa (até {MAX_PARADAS_ROTA} paradas)
            </span>
            <span className="rota-contador">{paradas.length}/{MAX_PARADAS_ROTA}</span>
            <button className="ghost small" onClick={sairDoModoRota}>Cancelar</button>
          </div>
        )}
      </div>

      {/* Painel das paradas selecionadas */}
      {modoRota && paradasClientes.length > 0 && (
        <div className="rota-painel">
          <div className="rota-painel-titulo">Paradas na ordem de visita</div>
          <div className="rota-lista">
            {paradasClientes.map((c, i) => (
              <div key={c.id} className="rota-item">
                <span className="rota-num">{i + 1}</span>
                <span className="rota-dot" style={{ background: c.cor ?? COR_ETAPA[c.etapa] }} />
                <span className="rota-nome">{c.nome}</span>
                <span className="rota-cidade">{c.cidade}</span>
                <button className="rota-remover" onClick={() => removerParada(c.id)} title="Remover parada">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
          <div className="rota-acoes">
            <button onClick={abrirRota} disabled={paradasClientes.length === 0}>
              <Navigation size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
              {paradasClientes.length === 1 ? "Abrir no Google Maps" : "Abrir rota no Google Maps"}
            </button>
            <button className="ghost" onClick={limparRota}>Limpar</button>
          </div>
          <p className="rota-hint">
            A rota abre no Google Maps usando o nome e endereço de cada cliente, chegando à loja cadastrada quando ela existe no Google.
          </p>
        </div>
      )}

      {/* Só o mapa */}
      <div className="mapa-full">
        {/* Lupa de busca de cliente */}
        <div className="mapa-busca">
          <Search size={15} className="mapa-busca-icone" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar cliente pelo nome..."
          />
          {busca && (
            <button className="mapa-busca-limpar" onClick={() => setBusca("")}><X size={14} /></button>
          )}
          {busca && (
            <div className="mapa-busca-resultados">
              {comCoordenadas
                .filter((c) => c.nome.toLowerCase().includes(busca.toLowerCase()))
                .slice(0, 6)
                .map((c) => (
                  <button
                    key={c.id}
                    className="mapa-busca-item"
                    onClick={() => { setAlvoMapa({ lat: c.lat, lng: c.lng, id: c.id }); setSelecionado(c.id); setBusca(""); }}
                  >
                    <span className="mapa-busca-dot" style={{ background: c.cor ?? COR_ETAPA[c.etapa] }} />
                    <span>{c.nome}</span>
                    <span className="mapa-busca-etapa">{c.etapa}</span>
                  </button>
                ))}
              {comCoordenadas.filter((c) => c.nome.toLowerCase().includes(busca.toLowerCase())).length === 0 && (
                <div className="mapa-busca-vazio">Nenhum cliente encontrado.</div>
              )}
            </div>
          )}
        </div>

        <MapContainer center={CENTRO_PADRAO} zoom={12} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ControladorMapa alvo={alvoMapa} />
          {comCoordenadas.map((c) => {
            const naRota = paradas.includes(c.id);
            const ordemRota = naRota ? paradas.indexOf(c.id) + 1 : null;
            return (
              <Marker
                key={c.id}
                position={[c.lat, c.lng]}
                icon={criarPinIcon(c.cor ?? COR_ETAPA[c.etapa], selecionado === c.id || naRota)}
                eventHandlers={{ click: () => clicarPin(c) }}
              >
                <Tooltip direction="top" offset={[0, -38]}>
                  <strong>{c.nome}</strong> — {c.etapa}
                  {ordemRota && <> • parada {ordemRota}</>}
                </Tooltip>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Sugestão de próximas atividades — abaixo do mapa */}
      <div className="section-card" style={{ marginTop: 18 }}>
        <div className="section-title">Sugestão de próxima atividade</div>
        {!sugestao ? (
          <div className="empty-state">Nenhuma sugestão disponível.</div>
        ) : (
          <>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>{sugestao.cliente_nome}</div>
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 10, fontSize: 13 }}>
              <div><span className="dl-label">Etapa: </span><Badge>{sugestao.etapa}</Badge></div>
              <div><span className="dl-label">Próxima etapa: </span>{sugestao.proxima_etapa ?? "—"}</div>
              <div><span className="dl-label">Progresso: </span>{sugestao.progresso_pct}</div>
            </div>
            <div className="feedback-card">
              <div className="feedback-title">Próxima atividade sugerida</div>
              <div className="feedback-text">{sugestao.proxima_atividade}</div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button className="ghost" onClick={() => setSugestao(gerarSugestaoAleatoria(todosClientes))}>
                <Dices size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Sortear outro
              </button>
              <button onClick={() => navigate("/agenda")}>
                <CalendarCheck size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Ir para a Agenda
              </button>
            </div>
          </>
        )}
      </div>

      {/* FAB cadastro — mantido */}
      <button className="fab" title="Cadastrar novo cliente" onClick={() => setModalCadastro(true)}>
        <Plus size={30} />
      </button>

      {/* Card do cliente (modal central padronizado) */}
      {clienteSel && (
        <CardCliente
          cliente={clienteSel}
          onClose={() => setSelecionado(null)}
          onEditar={() => setEditando(clienteSel)}
          onAbrirAgenda={() => navigate("/agenda")}
          refresh={refresh}
        />
      )}

      {editando && (
        <ModalEditarClienteCompleto cliente={editando} onClose={() => setEditando(null)} refresh={refresh} />
      )}
      {modalCadastro && (
        <ModalCadastroCliente onClose={() => setModalCadastro(false)} refresh={refresh} />
      )}
    </div>
  );
}
