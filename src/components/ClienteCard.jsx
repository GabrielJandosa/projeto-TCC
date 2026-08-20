import { useState } from "react";
import {
  Briefcase, User, Building2, ListChecks, History as HistoryIcon,
  Trophy, XCircle, ChevronRight, Save, Navigation, CalendarPlus, Pencil,
} from "lucide-react";
import {
  atualizarCliente,
  atualizarEtapaCliente,
  registrarHistorico,
  registrarPerda,
  salvarObservacoes,
  buscarHistoricoCliente,
  buscarUsuarios,
  formatarValor,
  obterProximaEtapa,
  MOTIVOS_PERDA,
  ETAPAS,
  COR_ETAPA,
} from "../services/clienteService";
import {
  buscarChecklist,
  toggleChecklist,
  calcularProgresso,
  etapaCompleta,
  todasEtapasAnterioresCompletas,
  obterResumoAtividades,
  ETAPAS_COM_CHECKLIST,
  CHECKLIST_ETAPAS,
} from "../services/checklistService";
import { gerarLinkGoogleMaps } from "../services/geoService";
import Badge from "./Badge";

const ABAS = [
  { id: "negocio", label: "Negócio", icon: Briefcase },
  { id: "pessoa", label: "Pessoa", icon: User },
  { id: "empresa", label: "Empresa", icon: Building2 },
  { id: "atividades", label: "Atividades", icon: ListChecks },
  { id: "historico", label: "Histórico", icon: HistoryIcon },
];

export default function ClienteCard({ cliente, onClose, onChange, onIrAgenda }) {
  const [aba, setAba] = useState("negocio");
  const [editando, setEditando] = useState(false);
  const [perdendo, setPerdendo] = useState(false);

  const usuarios = buscarUsuarios();
  const responsavel = usuarios.find((u) => u.id === cliente.responsavel_id);
  const resumo = obterResumoAtividades(cliente.id, cliente.etapa);
  const linkMaps = gerarLinkGoogleMaps(cliente);

  function ganhar() {
    if (!todasEtapasAnterioresCompletas(cliente.id)) return;
    registrarHistorico(cliente.id, "etapa", cliente.etapa, "Ganhou");
    atualizarEtapaCliente(cliente.id, "Ganhou");
    onChange?.();
  }

  function avancar() {
    const idx = ETAPAS.indexOf(cliente.etapa);
    const proxima = ETAPAS[idx + 1];
    if (!proxima) return;
    registrarHistorico(cliente.id, "etapa", cliente.etapa, proxima);
    atualizarEtapaCliente(cliente.id, proxima);
    onChange?.();
  }

  const podeGanhar = todasEtapasAnterioresCompletas(cliente.id);
  const completaAtual = cliente.etapa in CHECKLIST_ETAPAS && etapaCompleta(cliente.id, cliente.etapa);
  const finalizado = cliente.etapa === "Ganhou" || cliente.etapa === "Perdeu";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="cliente-card" onClick={(e) => e.stopPropagation()}>
        {/* Cabeçalho */}
        <div className="cc-header">
          <div>
            <div className="cc-nome">{cliente.nome}</div>
            <div className="cc-sub">
              <Badge>{cliente.etapa}</Badge> <Badge>{cliente.status}</Badge>
              <span className="cc-seg">{cliente.segmento}</span>
            </div>
          </div>
          <button className="cc-close" onClick={onClose}>✕</button>
        </div>

        {/* Próxima atividade — sempre visível */}
        <div className="cc-proxima">
          <span className="cc-proxima-label">Próxima atividade</span>
          <span className="cc-proxima-val">{resumo.proxima_atividade}</span>
        </div>

        {/* Abas */}
        <div className="cc-tabs">
          {ABAS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`cc-tab${aba === id ? " active" : ""}`}
              onClick={() => { setAba(id); setEditando(false); }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        <div className="cc-body">
          {aba === "negocio" && (
            <AbaNegocio
              cliente={cliente}
              responsavel={responsavel}
              editando={editando}
              setEditando={setEditando}
              onChange={onChange}
            />
          )}
          {aba === "pessoa" && (
            <AbaPessoa cliente={cliente} editando={editando} setEditando={setEditando} onChange={onChange} />
          )}
          {aba === "empresa" && (
            <AbaEmpresa cliente={cliente} editando={editando} setEditando={setEditando} onChange={onChange} />
          )}
          {aba === "atividades" && <AbaAtividades cliente={cliente} onChange={onChange} />}
          {aba === "historico" && <AbaHistorico cliente={cliente} />}
        </div>

        {/* Rodapé de ações */}
        <div className="cc-footer">
          {linkMaps && (
            <a href={linkMaps} target="_blank" rel="noreferrer" style={{ textDecoration: "none", flex: 1 }}>
              <button className="ghost" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Navigation size={14} /> Ir para o local
              </button>
            </a>
          )}
          {onIrAgenda && (
            <button className="ghost" onClick={() => onIrAgenda(cliente)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CalendarPlus size={14} /> Agenda
            </button>
          )}

          {!finalizado && (
            cliente.etapa === "Quente" ? (
              <button
                disabled={!podeGanhar}
                title={podeGanhar ? "Marcar como ganho" : "Conclua todas as etapas para ganhar"}
                onClick={ganhar}
                style={{ display: "flex", alignItems: "center", gap: 6 }}
              >
                <Trophy size={14} /> Ganhar
              </button>
            ) : (
              <button
                disabled={!completaAtual}
                title={completaAtual ? "Avançar de etapa" : "Conclua o checklist para avançar"}
                onClick={avancar}
                style={{ display: "flex", alignItems: "center", gap: 6 }}
              >
                Avançar <ChevronRight size={14} />
              </button>
            )
          )}
          {!finalizado && (
            <button className="danger" onClick={() => setPerdendo(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <XCircle size={14} /> Perder
            </button>
          )}
        </div>
      </div>

      {perdendo && (
        <ModalPerda
          cliente={cliente}
          onClose={() => setPerdendo(false)}
          onConfirm={() => { setPerdendo(false); onChange?.(); }}
        />
      )}
    </div>
  );
}

// ---------- ABA NEGÓCIO ----------
function AbaNegocio({ cliente, responsavel, editando, setEditando, onChange }) {
  const [obs, setObs] = useState(cliente.observacoes ?? "");
  const [obsSalva, setObsSalva] = useState(false);

  const [form, setForm] = useState({
    nome: cliente.nome, segmento: cliente.segmento, valor: cliente.valor,
    responsavel_id: cliente.responsavel_id,
  });
  const usuarios = buscarUsuarios();

  function salvarEdicao() {
    ["nome", "segmento", "valor", "responsavel_id"].forEach((c) => {
      registrarHistorico(cliente.id, c, cliente[c], c === "valor" ? form[c] : form[c]);
    });
    atualizarCliente(cliente.id, {
      nome: form.nome, segmento: form.segmento,
      valor: Number(form.valor), responsavel_id: Number(form.responsavel_id),
    });
    setEditando(false);
    onChange?.();
  }

  function salvarObs() {
    salvarObservacoes(cliente.id, obs);
    setObsSalva(true);
    setTimeout(() => setObsSalva(false), 1500);
    onChange?.();
  }

  if (editando) {
    return (
      <div>
        <Campo label="Estabelecimento"><input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></Campo>
        <div className="form-grid">
          <Campo label="Segmento"><input value={form.segmento} onChange={(e) => setForm({ ...form, segmento: e.target.value })} /></Campo>
          <Campo label="Valor (R$)"><input type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></Campo>
        </div>
        <Campo label="Responsável">
          <select value={form.responsavel_id} onChange={(e) => setForm({ ...form, responsavel_id: e.target.value })}>
            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </Campo>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={salvarEdicao}>Salvar</button>
          <button className="ghost" onClick={() => setEditando(false)}>Cancelar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="cc-edit-row">
        <button className="ghost small" onClick={() => setEditando(true)}><Pencil size={12} /> Editar dados</button>
      </div>

      <Linha label="Estabelecimento" valor={cliente.nome} />
      <Linha label="Segmento" valor={cliente.segmento} />
      <Linha label="Valor do negócio" valor={formatarValor(cliente.valor)} />
      <Linha label="Responsável" valor={responsavel?.nome ?? "—"} />
      {cliente.etapa === "Ganhou" && (
        <Linha label="Ganho em" valor={cliente.data_ganho ? new Date(cliente.data_ganho + "T12:00:00").toLocaleDateString("pt-BR") : "—"} />
      )}
      {cliente.etapa === "Perdeu" && cliente.motivo_perda && (
        <Linha label="Motivo da perda" valor={cliente.motivo_perda} />
      )}

      {/* Observações — campo de texto centralizado */}
      <div className="cc-obs-wrap">
        <div className="cc-obs-title">Observações</div>
        <textarea
          className="cc-obs"
          rows={4}
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          placeholder="Escreva observações sobre este negócio..."
        />
        <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
          <button className="ghost small" onClick={salvarObs} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Save size={12} /> {obsSalva ? "Salvo!" : "Salvar observações"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- ABA PESSOA ----------
function AbaPessoa({ cliente, editando, setEditando, onChange }) {
  const [form, setForm] = useState({
    contato_nome: cliente.contato_nome ?? "", contato_cargo: cliente.contato_cargo ?? "",
    contato_telefone: cliente.contato_telefone ?? "", contato_email: cliente.contato_email ?? "",
  });

  function salvar() {
    atualizarCliente(cliente.id, form);
    setEditando(false);
    onChange?.();
  }

  if (editando) {
    return (
      <div>
        <Campo label="Nome do responsável"><input value={form.contato_nome} onChange={(e) => setForm({ ...form, contato_nome: e.target.value })} /></Campo>
        <Campo label="Cargo"><input value={form.contato_cargo} onChange={(e) => setForm({ ...form, contato_cargo: e.target.value })} /></Campo>
        <div className="form-grid">
          <Campo label="Telefone"><input value={form.contato_telefone} onChange={(e) => setForm({ ...form, contato_telefone: e.target.value })} /></Campo>
          <Campo label="E-mail"><input value={form.contato_email} onChange={(e) => setForm({ ...form, contato_email: e.target.value })} /></Campo>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={salvar}>Salvar</button>
          <button className="ghost" onClick={() => setEditando(false)}>Cancelar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="cc-edit-row">
        <button className="ghost small" onClick={() => setEditando(true)}><Pencil size={12} /> Editar dados</button>
      </div>
      <Linha label="Responsável" valor={cliente.contato_nome} />
      <Linha label="Cargo" valor={cliente.contato_cargo} />
      <Linha label="Telefone" valor={cliente.contato_telefone} />
      <Linha label="E-mail" valor={cliente.contato_email} />
    </div>
  );
}

// ---------- ABA EMPRESA ----------
function AbaEmpresa({ cliente, editando, setEditando, onChange }) {
  const [form, setForm] = useState({
    razao_social: cliente.razao_social ?? "", cnpj: cliente.cnpj ?? "",
    ramo: cliente.ramo ?? "", funcionarios: cliente.funcionarios ?? 0,
    endereco: cliente.endereco ?? "", cidade: cliente.cidade ?? "", uf: cliente.uf ?? "",
  });

  function salvar() {
    atualizarCliente(cliente.id, { ...form, funcionarios: Number(form.funcionarios) });
    setEditando(false);
    onChange?.();
  }

  if (editando) {
    return (
      <div>
        <Campo label="Razão social"><input value={form.razao_social} onChange={(e) => setForm({ ...form, razao_social: e.target.value })} /></Campo>
        <div className="form-grid">
          <Campo label="CNPJ"><input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} /></Campo>
          <Campo label="Funcionários"><input type="number" value={form.funcionarios} onChange={(e) => setForm({ ...form, funcionarios: e.target.value })} /></Campo>
        </div>
        <Campo label="Ramo"><input value={form.ramo} onChange={(e) => setForm({ ...form, ramo: e.target.value })} /></Campo>
        <Campo label="Endereço"><input value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })} /></Campo>
        <div className="form-grid">
          <Campo label="Cidade"><input value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} /></Campo>
          <Campo label="UF"><input maxLength={2} value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value })} /></Campo>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={salvar}>Salvar</button>
          <button className="ghost" onClick={() => setEditando(false)}>Cancelar</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="cc-edit-row">
        <button className="ghost small" onClick={() => setEditando(true)}><Pencil size={12} /> Editar dados</button>
      </div>
      <Linha label="Razão social" valor={cliente.razao_social} />
      <Linha label="CNPJ" valor={cliente.cnpj} />
      <Linha label="Ramo" valor={cliente.ramo} />
      <Linha label="Funcionários" valor={cliente.funcionarios} />
      <Linha label="Endereço" valor={cliente.endereco} />
      <Linha label="Cidade / UF" valor={`${cliente.cidade ?? "—"} / ${cliente.uf ?? "—"}`} />
    </div>
  );
}

// ---------- ABA ATIVIDADES (por temperatura: Frio, Morno, Quente) ----------
function AbaAtividades({ cliente, onChange }) {
  return (
    <div>
      {ETAPAS_COM_CHECKLIST.map((etapa) => {
        const checklist = buscarChecklist(cliente.id, etapa);
        const prog = calcularProgresso(cliente.id, etapa);
        const editavel = cliente.etapa === etapa; // só edita a etapa atual

        return (
          <div key={etapa} className="cc-temp-bloco">
            <div className="cc-temp-header">
              <span className="cc-temp-nome" style={{ color: COR_ETAPA[etapa] }}>{etapa}</span>
              <span className="cc-temp-pct">{Math.round(prog * 100)}%</span>
            </div>
            <div className="progress-bar" style={{ marginBottom: 8 }}>
              <div style={{ width: `${prog * 100}%`, background: COR_ETAPA[etapa] }} />
            </div>
            {checklist.map((item) => (
              <label key={item.index} className={`checklist-item${item.concluido ? " done" : ""}`}>
                <input
                  type="checkbox"
                  checked={item.concluido}
                  disabled={!editavel}
                  title={editavel ? "" : "Só é possível editar o checklist da etapa atual"}
                  onChange={(e) => { toggleChecklist(cliente.id, etapa, item.index, e.target.checked); onChange?.(); }}
                />
                {item.texto}
              </label>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ---------- ABA HISTÓRICO ----------
function AbaHistorico({ cliente }) {
  const historico = buscarHistoricoCliente(cliente.id);

  if (!historico.length) {
    return <div className="empty-state">Nenhuma alteração registrada ainda.</div>;
  }

  return (
    <div className="cc-timeline">
      {historico.map((h) => (
        <div key={h.id} className="cc-timeline-item">
          <div className="cc-timeline-dot" />
          <div>
            <div className="cc-timeline-campo">{h.campo_alterado}</div>
            <div className="cc-timeline-val">{h.valor_antigo || "—"} → {h.valor_novo}</div>
            <div className="cc-timeline-data mono">{new Date(h.created_at).toLocaleString("pt-BR")}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- MODAL PERDA ----------
function ModalPerda({ cliente, onClose, onConfirm }) {
  const [motivoSel, setMotivoSel] = useState(MOTIVOS_PERDA[0]);
  const [complemento, setComplemento] = useState("");

  function confirmar() {
    const motivo = complemento.trim() ? `${motivoSel} — ${complemento.trim()}` : motivoSel;
    registrarPerda(cliente.id, motivo, cliente);
    onConfirm();
  }

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Marcar como perdido — {cliente.nome}</h3>
        <p style={{ fontSize: 13, color: "var(--text-3)", marginTop: 0 }}>
          Registre o motivo da perda. Fica gravado no histórico.
        </p>
        <Campo label="Motivo">
          <select value={motivoSel} onChange={(e) => setMotivoSel(e.target.value)}>
            {MOTIVOS_PERDA.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Campo>
        <Campo label="Detalhe (opcional)">
          <textarea rows={3} value={complemento} onChange={(e) => setComplemento(e.target.value)} placeholder="Ex.: pediu proposta 15% menor..." />
        </Campo>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button className="danger" onClick={confirmar}>Confirmar perda</button>
          <button className="ghost" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}

// ---------- helpers de layout ----------
function Linha({ label, valor }) {
  return (
    <div className="detalhe-linha">
      <span className="dl-label">{label}</span>
      <span className="dl-valor">{valor ?? "—"}</span>
    </div>
  );
}
function Campo({ label, children }) {
  return (
    <div className="form-row">
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}
