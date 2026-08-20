import { useState, useCallback } from "react";
import {
  Phone, MapPin, RotateCw, FileText, HeartHandshake, Zap,
  ChevronLeft, ChevronRight, Plus, Dices, CalendarCheck, CheckCircle2,
} from "lucide-react";
import {
  buscarAtividades,
  cadastrarAtividade,
  atualizarAtividade,
  concluirAtividade,
  deletarAtividade,
  TIPOS,
  PRIORIDADES,
  STATUS_LIST,
  COR_PRIORIDADE,
  COR_CONCLUIDA,
} from "../services/agendaService";
import { buscarClientes } from "../services/clienteService";
import {
  gerarSugestaoAleatoria,
  montarPrefillSugestao,
} from "../services/sugestaoService";
import KpiCard from "../components/KpiCard";
import Badge from "../components/Badge";
import Modal from "../components/Modal";

const ICONE_TIPO = {
  "Ligação": Phone,
  "Visita": MapPin,
  "Follow-up": RotateCw,
  "Proposta": FileText,
  "Pós-venda": HeartHandshake,
  "Reativação": Zap,
};

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function Agenda() {
  const [, setTick] = useState(0);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const [mesRef, setMesRef] = useState(() => {
    const d = new Date();
    return { ano: d.getFullYear(), mes: d.getMonth() };
  });
  const [dataSelecionada, setDataSelecionada] = useState(hojeISO());
  const [modalNova, setModalNova] = useState(false);
  const [prefill, setPrefill] = useState(null);
  const [editando, setEditando] = useState(null);

  const atividades = buscarAtividades();
  const clientes = buscarClientes();

  // Sugestão inteligente — sorteada uma vez, re-sorteável pelo botão
  const [sugestao, setSugestao] = useState(() => gerarSugestaoAleatoria(clientes));

  // ── KPIs ──
  const hoje = hojeISO();
  const em7dias = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  })();

  const total = atividades.length;
  const hojeQtd = atividades.filter((a) => a.data_atividade === hoje).length;
  const semanaQtd = atividades.filter((a) => a.data_atividade >= hoje && a.data_atividade <= em7dias).length;
  const pendentes = atividades.filter((a) => a.status === "Pendente").length;
  const vencidas = atividades.filter((a) => a.status === "Pendente" && a.data_atividade < hoje).length;

  // ── Grade do calendário ──
  const primeiroDia = new Date(mesRef.ano, mesRef.mes, 1);
  const inicioGrade = new Date(primeiroDia);
  inicioGrade.setDate(1 - primeiroDia.getDay());

  const diasGrade = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicioGrade);
    d.setDate(inicioGrade.getDate() + i);
    return d;
  });

  const nomeMes = primeiroDia.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  function mudarMes(delta) {
    setMesRef(({ ano, mes }) => {
      const d = new Date(ano, mes + delta, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });
  }

  function corEvento(a) {
    return a.status === "Concluída" ? COR_CONCLUIDA : COR_PRIORIDADE[a.prioridade] ?? "#4F7DFF";
  }

  const atividadesDoDia = atividades
    .filter((a) => a.data_atividade === dataSelecionada)
    .sort((a, b) => (a.hora ?? "").localeCompare(b.hora ?? ""));

  const dataSelFmt = new Date(dataSelecionada + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit", month: "long", year: "numeric",
  });

  function abrirNova(pre = null) {
    setPrefill(pre);
    setModalNova(true);
  }

  return (
    <div>
      <h1 className="page-title">Agenda Inteligente</h1>
      <p className="page-caption">
        Calendário operacional com tarefas, acompanhamento comercial e sugestões automáticas do CRM.
      </p>

      <div className="kpi-grid">
        <KpiCard titulo="Total" valor={total} />
        <KpiCard titulo="Hoje" valor={hojeQtd} />
        <KpiCard titulo="Próx. 7 dias" valor={semanaQtd} tipo="warning" />
        <KpiCard titulo="Pendentes" valor={pendentes} tipo="warning" />
        <KpiCard titulo="Vencidas" valor={vencidas} tipo="danger" />
      </div>

      {/* legenda */}
      <div className="legenda" style={{ marginBottom: 12 }}>
        {PRIORIDADES.map((p) => (
          <span key={p}><span className="dot" style={{ background: COR_PRIORIDADE[p] }} />{p}</span>
        ))}
        <span><span className="dot" style={{ background: COR_CONCLUIDA }} />Concluída</span>
      </div>

      {/* ── CALENDÁRIO + PAINEL DO DIA ── */}
      <div style={{ display: "grid", gridTemplateColumns: "3fr 1.2fr", gap: 18, alignItems: "start" }} className="agenda-layout">
        <div className="section-card">
          <div className="cal-header">
            <div style={{ display: "flex", gap: 8 }}>
              <button className="ghost small" onClick={() => mudarMes(-1)}><ChevronLeft size={14} /></button>
              <button className="ghost small" onClick={() => mudarMes(1)}><ChevronRight size={14} /></button>
              <button className="ghost small" onClick={() => setMesRef({ ano: new Date().getFullYear(), mes: new Date().getMonth() })}>Hoje</button>
            </div>
            <div className="cal-title">{nomeMes}</div>
            <span style={{ width: 80 }} />
          </div>

          <div className="cal-grid">
            {DIAS_SEMANA.map((d) => <div key={d} className="cal-dow">{d}</div>)}

            {diasGrade.map((dia) => {
              const iso = dia.toISOString().slice(0, 10);
              const doDia = atividades.filter((a) => a.data_atividade === iso);
              const outroMes = dia.getMonth() !== mesRef.mes;

              return (
                <div
                  key={iso}
                  className={`cal-day${outroMes ? " outro-mes" : ""}${iso === hoje ? " hoje" : ""}${iso === dataSelecionada ? " sel" : ""}`}
                  onClick={() => setDataSelecionada(iso)}
                >
                  <div className="dia-num">{dia.getDate()}</div>
                  {doDia.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      className="cal-evento"
                      style={{ background: corEvento(a) }}
                      onClick={(e) => { e.stopPropagation(); setEditando(a); }}
                    >
                      {a.hora} {a.titulo}
                    </div>
                  ))}
                  {doDia.length > 3 && <div style={{ fontSize: 10, color: "var(--text-3)" }}>+{doDia.length - 3} mais</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Painel do dia */}
        <div>
          <div className="section-card" style={{ marginBottom: 16 }}>
            <div className="section-title" style={{ marginBottom: 6 }}>Data selecionada</div>
            <div style={{ fontSize: 20, fontWeight: 800, textTransform: "capitalize" }}>{dataSelFmt}</div>
          </div>

          <div className="section-title">Atividades do dia ({atividadesDoDia.length})</div>
          {atividadesDoDia.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>Nenhuma atividade agendada para esta data.</div>
          ) : (
            atividadesDoDia.map((a) => {
              const Icon = ICONE_TIPO[a.tipo] ?? Phone;
              return (
                <div key={a.id} className={`atividade-card${a.status === "Concluída" ? " concluida" : ""}`}>
                  <div className="at-icone"><Icon size={16} /></div>
                  <div style={{ flex: 1 }}>
                    <div className="at-titulo">{a.hora} — {a.titulo}</div>
                    <div className="at-meta">{a.cliente_nome ?? "Sem cliente"}</div>
                    <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
                      <Badge>{a.prioridade}</Badge><Badge>{a.status}</Badge>
                    </div>
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      {a.status !== "Concluída" && (
                        <button className="success small" onClick={() => { concluirAtividade(a.id); refresh(); }}>Concluir</button>
                      )}
                      <button className="ghost small" onClick={() => setEditando(a)}>Abrir</button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── SUGESTÃO INTELIGENTE ── */}
      <div className="section-card" style={{ marginTop: 20 }}>
        <div className="section-title">Sugestão inteligente de próxima atividade</div>

        {!sugestao ? (
          <div className="empty-state">Nenhuma sugestão disponível.</div>
        ) : (
          <>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 10 }}>{sugestao.cliente_nome}</div>

            <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 10, fontSize: 13 }}>
              <div><span className="dl-label">Etapa atual: </span><Badge>{sugestao.etapa}</Badge></div>
              <div><span className="dl-label">Próxima etapa: </span>{sugestao.proxima_etapa ?? "—"}</div>
            </div>

            <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 6 }}>
              Progresso da etapa: {sugestao.progresso_pct} — {sugestao.concluidos} de {sugestao.total} concluídas
            </div>
            <div className="progress-bar" style={{ marginBottom: 14 }}>
              <div style={{ width: `${sugestao.progresso * 100}%`, background: "var(--accent)" }} />
            </div>

            <div className="feedback-card">
              <div className="feedback-title">Próxima atividade sugerida</div>
              <div className="feedback-text">{sugestao.proxima_atividade}</div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button className="ghost" onClick={() => setSugestao(gerarSugestaoAleatoria(clientes))}>
                <Dices size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Sortear outro cliente
              </button>
              <button onClick={() => abrirNova(montarPrefillSugestao(sugestao, dataSelecionada))}>
                <CalendarCheck size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Agendar esta sugestão
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── FAB ── */}
      <button className="fab" title="Agendar nova atividade" onClick={() => abrirNova(null)}>
        <Plus size={30} />
      </button>

      {modalNova && (
        <ModalNovaAtividade
          clientes={clientes}
          prefill={prefill}
          dataSelecionada={dataSelecionada}
          onClose={() => { setModalNova(false); setPrefill(null); }}
          refresh={refresh}
        />
      )}
      {editando && (
        <ModalAtividade
          atividade={editando}
          clientes={clientes}
          onClose={() => setEditando(null)}
          refresh={refresh}
        />
      )}
    </div>
  );
}

// Modal de atividade existente — abas Detalhes / Editar
function ModalAtividade({ atividade, clientes, onClose, refresh }) {
  const [aba, setAba] = useState("detalhes");
  const [form, setForm] = useState({
    titulo: atividade.titulo,
    descricao: atividade.descricao ?? "",
    data_atividade: atividade.data_atividade,
    hora: atividade.hora,
    prioridade: atividade.prioridade,
    tipo: atividade.tipo,
    status: atividade.status,
  });

  const campo = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const Icon = ICONE_TIPO[atividade.tipo] ?? Phone;

  function salvar() {
    atualizarAtividade(atividade.id, form);
    refresh();
    onClose();
  }
  function excluir() {
    deletarAtividade(atividade.id);
    refresh();
    onClose();
  }

  return (
    <Modal titulo="Atividade" onClose={onClose}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, borderBottom: "1px solid var(--border)" }}>
        <button className={aba === "detalhes" ? "" : "ghost"} onClick={() => setAba("detalhes")}>Detalhes</button>
        <button className={aba === "editar" ? "" : "ghost"} onClick={() => setAba("editar")}>Editar</button>
      </div>

      {aba === "detalhes" ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 800, marginBottom: 10 }}>
            <Icon size={20} /> {atividade.titulo}
          </div>
          <div style={{ marginBottom: 14 }}><Badge>{atividade.prioridade}</Badge> <Badge>{atividade.status}</Badge></div>

          <div className="detalhe-linha"><span className="dl-label">Cliente</span><span className="dl-valor">{atividade.cliente_nome ?? "—"}</span></div>
          <div className="detalhe-linha"><span className="dl-label">Tipo</span><span className="dl-valor">{atividade.tipo}</span></div>
          <div className="detalhe-linha"><span className="dl-label">Data</span><span className="dl-valor">{new Date(atividade.data_atividade + "T12:00:00").toLocaleDateString("pt-BR")}</span></div>
          <div className="detalhe-linha"><span className="dl-label">Horário</span><span className="dl-valor">{atividade.hora}</span></div>

          {atividade.descricao && (
            <div style={{ marginTop: 12 }}>
              <div className="dl-label">Descrição</div>
              <div style={{ color: "var(--text-2)", fontSize: 13, marginTop: 4, whiteSpace: "pre-wrap" }}>{atividade.descricao}</div>
            </div>
          )}

          {atividade.status !== "Concluída" && (
            <button
              className="success"
              style={{ width: "100%", marginTop: 18, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              onClick={() => { concluirAtividade(atividade.id); refresh(); onClose(); }}
            >
              <CheckCircle2 size={15} /> Marcar como concluída
            </button>
          )}
        </>
      ) : (
        <>
          <div className="form-row">
            <label className="field-label">Título</label>
            <input value={form.titulo} onChange={campo("titulo")} />
          </div>
          <div className="form-row">
            <label className="field-label">Descrição</label>
            <textarea rows={3} value={form.descricao} onChange={campo("descricao")} />
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label className="field-label">Data</label>
              <input type="date" value={form.data_atividade} onChange={campo("data_atividade")} />
            </div>
            <div className="form-row">
              <label className="field-label">Horário</label>
              <input type="time" value={form.hora} onChange={campo("hora")} />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label className="field-label">Prioridade</label>
              <select value={form.prioridade} onChange={campo("prioridade")}>
                {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-row">
              <label className="field-label">Tipo</label>
              <select value={form.tipo} onChange={campo("tipo")}>
                {TIPOS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-row">
              <label className="field-label">Status</label>
              <select value={form.status} onChange={campo("status")}>
                {STATUS_LIST.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button onClick={salvar}>Salvar alterações</button>
            <button className="danger" onClick={excluir}>Excluir</button>
            <button className="ghost" onClick={onClose}>Cancelar</button>
          </div>
        </>
      )}
    </Modal>
  );
}

// Modal de nova atividade — com prefill opcional vindo da sugestão
function ModalNovaAtividade({ clientes, prefill, dataSelecionada, onClose, refresh }) {
  const [form, setForm] = useState({
    titulo: prefill?.titulo ?? "",
    descricao: prefill?.descricao ?? "",
    data_atividade: prefill?.data_atividade ?? dataSelecionada,
    hora: prefill?.hora ?? "09:00",
    prioridade: prefill?.prioridade ?? "Normal",
    tipo: prefill?.tipo ?? TIPOS[0],
    cliente_id: prefill?.cliente_id ?? (clientes[0]?.id ?? ""),
  });
  const [erro, setErro] = useState("");

  const campo = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function salvar() {
    if (!form.titulo.trim()) { setErro("Informe o título da atividade."); return; }
    cadastrarAtividade({
      ...form,
      cliente_id: form.cliente_id ? Number(form.cliente_id) : null,
      responsavel_id: 1,
    });
    refresh();
    onClose();
  }

  return (
    <Modal titulo="Agendar atividade" onClose={onClose}>
      <p style={{ fontSize: 12, color: "var(--text-3)", marginTop: 0 }}>
        Agende uma atividade manualmente ou use uma sugestão automática do CRM.
      </p>

      <div className="form-grid">
        <div className="form-row" style={{ gridColumn: "1 / -1" }}>
          <label className="field-label">Título da atividade</label>
          <input value={form.titulo} onChange={campo("titulo")} placeholder="Ex: Ligação comercial - Cliente X" />
        </div>
      </div>

      <div className="form-row">
        <label className="field-label">Descrição</label>
        <textarea rows={3} value={form.descricao} onChange={campo("descricao")} />
      </div>

      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Data</label>
          <input type="date" value={form.data_atividade} onChange={campo("data_atividade")} />
        </div>
        <div className="form-row">
          <label className="field-label">Horário</label>
          <input type="time" value={form.hora} onChange={campo("hora")} />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Tipo</label>
          <select value={form.tipo} onChange={campo("tipo")}>
            {TIPOS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div className="form-row">
          <label className="field-label">Prioridade</label>
          <select value={form.prioridade} onChange={campo("prioridade")}>
            {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="form-row">
          <label className="field-label">Cliente</label>
          <select value={form.cliente_id} onChange={campo("cliente_id")}>
            <option value="">— Nenhum —</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.id} - {c.nome}</option>)}
          </select>
        </div>
      </div>

      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={salvar}>Agendar atividade</button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
