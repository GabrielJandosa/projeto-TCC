import { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trophy, XCircle, Check } from "lucide-react";
import {
  buscarClientes,
  buscarUsuarios,
  buscarOportunidades,
  atualizarEtapaCliente,
  registrarHistorico,
  registrarPerda,
  formatarValor,
  ETAPAS,
  COR_ETAPA,
  MOTIVOS_PERDA,
} from "../services/clienteService";
import {
  calcularProgresso,
  etapaCompleta,
  concluirTodasAtividades,
  CHECKLIST_ETAPAS,
} from "../services/checklistService";
import FiltrosClientes from "../components/FiltrosClientes";
import CardCliente from "../components/CardCliente";
import AvatarVendedor from "../components/AvatarVendedor";
import ModalCadastroCliente from "../components/ModalCadastroCliente";
import ModalEditarClienteCompleto from "../components/ModalEditarClienteCompleto";
import Modal from "../components/Modal";

const COLUNAS = ["Frio", "Morno", "Quente", "Ganhou", "Perdeu"];

export default function Kanban() {
  const navigate = useNavigate();
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [selecionado, setSelecionado] = useState(null);
  const [editando, setEditando] = useState(null);
  const [perdendo, setPerdendo] = useState(null);
  const [modalCadastro, setModalCadastro] = useState(false);
  const [arrastando, setArrastando] = useState(null);
  const [colHover, setColHover] = useState(null);

  const todosClientes = buscarClientes();
  const usuarios = buscarUsuarios();
  const mercado = buscarOportunidades();

  const [filtroSegmento, setFiltroSegmento] = useState("Todos");
  const [filtroOportunidade, setFiltroOportunidade] = useState("Todos");
  const [filtroResponsavel, setFiltroResponsavel] = useState("Todos");

  const segmentos = [...new Set(todosClientes.map((c) => c.segmento).filter(Boolean))].sort();
  const oportunidades = [...new Set(mercado.map((m) => m.oportunidade))].sort();

  const clientes = useMemo(() => {
    return todosClientes.filter((c) => {
      if (filtroSegmento !== "Todos" && c.segmento !== filtroSegmento) return false;
      if (filtroResponsavel !== "Todos" && String(c.responsavel_id) !== String(filtroResponsavel)) return false;
      if (filtroOportunidade !== "Todos") {
        const validos = mercado.filter((m) => m.oportunidade === filtroOportunidade).map((m) => m.grupo);
        if (!validos.includes(c.segmento)) return false;
      }
      return true;
    });
  }, [todosClientes, mercado, filtroSegmento, filtroResponsavel, filtroOportunidade]);

  const clienteSel = selecionado ? todosClientes.find((c) => c.id === selecionado) : null;

  // ── Regras de movimentação ──
  // Retorna { ok, motivo } se o movimento é permitido
  function podeMover(cliente, destino) {
    if (cliente.etapa === destino) return { ok: false };

    const ordemChecklist = ["Frio", "Morno", "Quente"];
    const idxAtual = ETAPAS.indexOf(cliente.etapa);
    const idxDestino = ETAPAS.indexOf(destino);

    // Perder: sempre permitido, de qualquer etapa, mas exige justificativa
    if (destino === "Perdeu") return { ok: true, exigeJustificativa: true };

    // Ganhar: sempre permitido, de qualquer etapa (marca todas as atividades como concluídas)
    if (destino === "Ganhou") return { ok: true, ganhou: true };

    // Subir de etapa (Frio→Morno→Quente): exige o checklist da etapa atual completo
    if (idxDestino > idxAtual && ordemChecklist.includes(cliente.etapa)) {
      if (!etapaCompleta(cliente.id, cliente.etapa)) {
        return { ok: false, motivo: `Conclua o checklist de ${cliente.etapa} para subir de etapa.` };
      }
    }
    // Retroceder é livre
    return { ok: true };
  }

  function mover(cliente, destino) {
    const r = podeMover(cliente, destino);
    if (!r.ok) {
      if (r.motivo) alert(r.motivo);
      return;
    }
    if (r.exigeJustificativa) {
      setPerdendo(cliente);
      return;
    }
    // Ganhar conclui todas as atividades de todas as etapas
    if (r.ganhou) {
      concluirTodasAtividades(cliente.id);
    }
    registrarHistorico(cliente.id, "etapa", cliente.etapa, destino);
    atualizarEtapaCliente(cliente.id, destino);
    refresh();
  }

  function onDrop(destino) {
    if (arrastando) mover(arrastando, destino);
    setArrastando(null);
    setColHover(null);
  }

  const emAberto = clientes.filter((c) => ["Frio", "Morno", "Quente"].includes(c.etapa));
  const valorFunil = emAberto.reduce((s, c) => s + Number(c.valor || 0), 0);

  return (
    <div>
      <h1 className="page-title">Kanban Comercial</h1>
      <p className="page-caption">
        Arraste os cards entre as etapas. Clique num card para ver os detalhes completos.
      </p>

      <FiltrosClientes
        segmentos={segmentos} oportunidades={oportunidades} usuarios={usuarios}
        filtroSegmento={filtroSegmento} setFiltroSegmento={setFiltroSegmento}
        filtroOportunidade={filtroOportunidade} setFiltroOportunidade={setFiltroOportunidade}
        filtroResponsavel={filtroResponsavel} setFiltroResponsavel={setFiltroResponsavel}
        mostrarEtapa={false}
      />

      <div style={{ display: "flex", gap: 20, margin: "4px 2px 18px", fontSize: 13, color: "var(--text-3)" }}>
        <span>Em negociação: <strong style={{ color: "var(--text-1)" }}>{formatarValor(valorFunil)}</strong></span>
        <span>No funil: <strong style={{ color: "var(--text-1)" }}>{emAberto.length}</strong></span>
      </div>

      <div className="kanban-board">
        {COLUNAS.map((etapa) => {
          const doGrupo = clientes.filter((c) => c.etapa === etapa);
          return (
            <div
              key={etapa}
              className={`kanban-col${colHover === etapa ? " drop-hover" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setColHover(etapa); }}
              onDragLeave={() => setColHover((h) => (h === etapa ? null : h))}
              onDrop={() => onDrop(etapa)}
            >
              <div className="kanban-col-header" style={{ "--col-cor": COR_ETAPA[etapa] }}>
                <span className="col-nome" style={{ color: COR_ETAPA[etapa] }}>{etapa}</span>
                <span className="col-qtd">{doGrupo.length}</span>
              </div>

              {doGrupo.map((cliente) => (
                <CartaoKanban
                  key={cliente.id}
                  cliente={cliente}
                  vendedor={usuarios.find((u) => u.id === cliente.responsavel_id)}
                  arrastando={arrastando?.id === cliente.id}
                  onDragStart={() => setArrastando(cliente)}
                  onDragEnd={() => { setArrastando(null); setColHover(null); }}
                  onClick={() => setSelecionado(cliente.id)}
                  onGanhar={() => mover(cliente, "Ganhou")}
                  onPerder={() => setPerdendo(cliente)}
                />
              ))}

              {doGrupo.length === 0 && <div className="kanban-empty">Solte aqui</div>}
            </div>
          );
        })}
      </div>

      <button className="fab" title="Cadastrar novo cliente" onClick={() => setModalCadastro(true)}>
        <Plus size={30} />
      </button>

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
      {perdendo && (
        <ModalPerda cliente={perdendo} onClose={() => setPerdendo(null)} refresh={refresh} />
      )}
      {modalCadastro && (
        <ModalCadastroCliente onClose={() => setModalCadastro(false)} refresh={refresh} />
      )}
    </div>
  );
}

function CartaoKanban({ cliente, vendedor, arrastando, onDragStart, onDragEnd, onClick, onGanhar, onPerder }) {
  const temChecklist = cliente.etapa in CHECKLIST_ETAPAS;
  const progresso = temChecklist ? calcularProgresso(cliente.id, cliente.etapa) : null;
  const ehFinalizado = cliente.etapa === "Ganhou" || cliente.etapa === "Perdeu";
  const produtos = cliente.produtos ?? [];

  return (
    <div
      className={`kanban-card${arrastando ? " dragging" : ""}`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
    >
      <div className="kc-top">
        <div className="kc-nome">{cliente.nome}</div>
        <div className="kc-valor">{formatarValor(cliente.valor)}</div>
      </div>
      <div className="kc-info">{cliente.segmento} • {cliente.cidade}</div>

      {produtos.length > 0 && (
        <div className="kc-produtos">
          {produtos.map((p, i) => (
            <span key={i} className="kc-prod-tag">{p.modelo}</span>
          ))}
        </div>
      )}

      {cliente.etapa === "Perdeu" && cliente.motivo_perda && (
        <div className="kc-motivo">Motivo: {cliente.motivo_perda}</div>
      )}

      {temChecklist && (
        <div className="kc-progress-row">
          <div className="progress-bar">
            <div style={{ width: `${progresso * 100}%`, background: COR_ETAPA[cliente.etapa] }} />
          </div>
          <span className="kc-pct">{Math.round(progresso * 100)}%</span>
        </div>
      )}

      {/* Ganhar/Perder disponíveis em qualquer etapa ativa — sempre clicáveis */}
      {!ehFinalizado && (
        <div className="kc-actions" onClick={(e) => e.stopPropagation()}>
          <button className="kc-btn-primary" title="Marcar como ganho (conclui todas as atividades)" onClick={onGanhar}>
            <Trophy size={13} /> Ganhar
          </button>
          <button className="kc-btn-danger" title="Marcar como perdido" onClick={onPerder}>
            <XCircle size={13} />
          </button>
        </div>
      )}

      {ehFinalizado && (
        <div className="kc-actions">
          {cliente.etapa === "Ganhou" && <span className="kc-tag-ganhou"><Check size={12} /> Ganho</span>}
          {cliente.etapa === "Perdeu" && <span className="kc-tag-perdeu"><XCircle size={12} /> Perdido</span>}
        </div>
      )}

      {/* Rodapé: vendedor responsável */}
      <div className="kc-vendedor">
        <AvatarVendedor usuario={vendedor} size={26} />
        <span className="kc-vendedor-nome">{vendedor?.nome ?? "—"}</span>
      </div>
    </div>
  );
}

function ModalPerda({ cliente, onClose, refresh }) {
  const [motivoSel, setMotivoSel] = useState(MOTIVOS_PERDA[0]);
  const [complemento, setComplemento] = useState("");

  function confirmar() {
    const motivo = complemento.trim() ? `${motivoSel} — ${complemento.trim()}` : motivoSel;
    registrarPerda(cliente.id, motivo, cliente);
    refresh();
    onClose();
  }

  return (
    <Modal titulo={`Marcar como perdido — ${cliente.nome}`} onClose={onClose}>
      <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: 0 }}>
        Registre o motivo da perda. Fica gravado no histórico do cliente.
      </p>
      <div className="form-row">
        <label className="field-label">Motivo</label>
        <select value={motivoSel} onChange={(e) => setMotivoSel(e.target.value)}>
          {MOTIVOS_PERDA.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label className="field-label">Detalhe (opcional)</label>
        <textarea rows={3} value={complemento} onChange={(e) => setComplemento(e.target.value)}
          placeholder="Ex.: cliente pediu proposta 15% menor..." />
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="danger" onClick={confirmar}>Confirmar perda</button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
