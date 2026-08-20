import { useState, useCallback, useMemo } from "react";
import { Plus } from "lucide-react";
import {
  buscarEstoque,
  cadastrarProduto,
  atualizarStatusEstoque,
  removerDoEstoque,
  liberarProduto,
  MODELOS_PRODUTO,
  STATUS_ESTOQUE,
} from "../services/produtoService";
import Badge from "../components/Badge";
import Modal from "../components/Modal";
import KpiCard from "../components/KpiCard";

export default function Produtos() {
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  return (
    <div>
      <h1 className="page-title">Produtos e Estoque</h1>
      <p className="page-caption">Controle de estoque dos produtos comercializados.</p>

      <TemaProdutos refresh={refresh} />
    </div>
  );
}

// ── PRODUTOS: controle de estoque ──
function TemaProdutos({ refresh }) {
  const [cadastrando, setCadastrando] = useState(false);
  const [foraDoEstoque, setForaDoEstoque] = useState(null); // item indo p/ fora do estoque
  const estoque = buscarEstoque();

  // filtros
  const [filtroModelo, setFiltroModelo] = useState("Todos");
  const [filtroStatus, setFiltroStatus] = useState("Todos");
  const [buscaCliente, setBuscaCliente] = useState("");
  const [buscaProduto, setBuscaProduto] = useState("");
  const [mostrarFora, setMostrarFora] = useState(false); // itens fora do estoque

  const filtrado = useMemo(() => {
    return estoque.filter((m) => {
      // por padrão, oculta "Fora do estoque" (a menos que o usuário peça, ou filtre por ele)
      if (!mostrarFora && filtroStatus !== "Fora do estoque" && m.status === "Fora do estoque") return false;
      if (filtroModelo !== "Todos" && m.modelo !== filtroModelo) return false;
      if (filtroStatus !== "Todos" && m.status !== filtroStatus) return false;
      if (buscaProduto && !`${m.modelo} ${m.serial}`.toLowerCase().includes(buscaProduto.toLowerCase())) return false;
      if (buscaCliente && !(m.cliente_nome ?? "").toLowerCase().includes(buscaCliente.toLowerCase())) return false;
      return true;
    });
  }, [estoque, filtroModelo, filtroStatus, buscaProduto, buscaCliente, mostrarFora]);

  const total = estoque.length;
  const disponiveis = estoque.filter((m) => m.status === "Disponível").length;
  const emUso = estoque.filter((m) => m.status === "Em uso").length;
  const fora = estoque.filter((m) => m.status === "Fora do estoque").length;

  return (
    <div>
      <div className="kpi-grid">
        <KpiCard titulo="Total de produtos" valor={total} />
        <KpiCard titulo="Disponíveis" valor={disponiveis} tipo="success" />
        <KpiCard titulo="Em uso" valor={emUso} tipo="warning" />
        <KpiCard titulo="Fora do estoque" valor={fora} tipo="danger" />
      </div>

      <div className="section-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
          <div className="section-title" style={{ margin: 0 }}>Estoque de produtos</div>
          <button onClick={() => setCadastrando(true)}><Plus size={14} style={{ verticalAlign: "middle", marginRight: 4 }} /> Cadastrar produto</button>
        </div>

        {/* Filtros */}
        <div className="filtros-bar" style={{ marginBottom: 14 }}>
          <div className="filtro-item">
            <label className="field-label">Modelo</label>
            <select value={filtroModelo} onChange={(e) => setFiltroModelo(e.target.value)}>
              <option>Todos</option>
              {MODELOS_PRODUTO.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="filtro-item">
            <label className="field-label">Status</label>
            <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
              <option>Todos</option>
              {STATUS_ESTOQUE.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="filtro-item">
            <label className="field-label">Buscar produto (modelo / serial)</label>
            <input value={buscaProduto} onChange={(e) => setBuscaProduto(e.target.value)} placeholder="Ex.: Premium ou SN-001" />
          </div>
          <div className="filtro-item">
            <label className="field-label">Buscar cliente</label>
            <input value={buscaCliente} onChange={(e) => setBuscaCliente(e.target.value)} placeholder="Nome do estabelecimento" />
          </div>
          <label className="check-toggle">
            <input type="checkbox" checked={mostrarFora} onChange={(e) => setMostrarFora(e.target.checked)} />
            Mostrar fora do estoque
          </label>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Modelo</th><th>Serial</th><th>Status</th><th>Cliente</th><th>Plano</th><th>Modalidade</th><th>Ações</th></tr>
            </thead>
            <tbody>
              {filtrado.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-4)", padding: 24 }}>Nenhum produto encontrado.</td></tr>
              ) : (
                filtrado.map((m) => (
                  <tr key={m.id}>
                    <td>{m.modelo}</td>
                    <td className="mono">{m.serial}</td>
                    <td><Badge>{m.status}</Badge></td>
                    <td>{m.cliente_nome ?? "—"}</td>
                    <td>{m.plano ?? "—"}</td>
                    <td>{m.modalidade ?? "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        {m.status === "Em uso" && (
                          <button className="ghost small" onClick={() => { liberarProduto(m.id); refresh(); }} title="Liberar (voltar ao estoque)">Liberar</button>
                        )}
                        {m.status === "Fora do estoque" ? (
                          <button className="ghost small" onClick={() => { atualizarStatusEstoque(m.id, "Disponível"); refresh(); }} title="Retornar ao estoque">Retornar</button>
                        ) : (
                          <button className="ghost small" onClick={() => setForaDoEstoque(m)} title="Remover do estoque">Remover</button>
                        )}
                      </div>
                      {m.status === "Fora do estoque" && m.motivo_saida && (
                        <div style={{ fontSize: 10.5, color: "var(--danger)", marginTop: 4 }}>{m.motivo_saida}</div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 11, color: "var(--text-4)", marginTop: 10 }}>{filtrado.length} de {total} produtos</p>
      </div>

      {cadastrando && <ModalCadastrarProduto onClose={() => setCadastrando(false)} refresh={refresh} />}
      {foraDoEstoque && (
        <ModalRemoverEstoque
          item={foraDoEstoque}
          onClose={() => setForaDoEstoque(null)}
          refresh={refresh}
        />
      )}
    </div>
  );
}

function ModalCadastrarProduto({ onClose, refresh }) {
  const [modelo, setModelo] = useState(MODELOS_PRODUTO[0]);
  const [serial, setSerial] = useState("");
  const [erro, setErro] = useState("");

  function salvar() {
    if (!serial.trim()) { setErro("Informe o serial do produto."); return; }
    const r = cadastrarProduto({ modelo, serial });
    if (r.erro) { setErro(r.erro); return; }
    refresh();
    onClose();
  }

  return (
    <Modal titulo="Cadastrar produto no estoque" onClose={onClose}>
      <div className="form-row">
        <label className="field-label">Modelo</label>
        <select value={modelo} onChange={(e) => setModelo(e.target.value)}>
          {MODELOS_PRODUTO.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label className="field-label">Serial (código único)</label>
        <input value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="Ex.: SN-00125" />
      </div>
      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={salvar}>Cadastrar</button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}

function ModalRemoverEstoque({ item, onClose, refresh }) {
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");

  function confirmar() {
    if (!motivo.trim()) { setErro("Informe o motivo (troca, defeito, etc.)."); return; }
    removerDoEstoque(item.id, motivo.trim());
    refresh();
    onClose();
  }

  return (
    <Modal titulo={`Remover do estoque — ${item.serial}`} onClose={onClose}>
      <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: 0 }}>
        O produto ficará marcado como <strong>Fora do estoque</strong>. Informe o motivo.
      </p>
      <div className="form-row">
        <label className="field-label">Motivo</label>
        <textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: defeito, troca por outro modelo..." />
      </div>
      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="danger" onClick={confirmar}>Remover do estoque</button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
