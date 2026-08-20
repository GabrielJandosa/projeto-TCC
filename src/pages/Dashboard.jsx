import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from "recharts";
import { buscarClientes, formatarValor, ETAPAS, COR_ETAPA } from "../services/clienteService";
import { buscarAtividades } from "../services/agendaService";
import { buscarProgressoTodos } from "../services/checklistService";
import KpiCard from "../components/KpiCard";
import Badge from "../components/Badge";

function hojeISO() { return new Date().toISOString().slice(0, 10); }
function inicioFimSemana() {
  const hoje = new Date();
  const inicio = new Date(hoje); inicio.setDate(hoje.getDate() - hoje.getDay());
  const fim = new Date(inicio); fim.setDate(inicio.getDate() + 6);
  return [inicio.toISOString().slice(0, 10), fim.toISOString().slice(0, 10)];
}

const TOOLTIP_STYLE = {
  contentStyle: { background: "#161D33", border: "1px solid rgba(148,163,184,.2)", borderRadius: 10, fontSize: 12, color: "#F8FAFC" },
};

const TEMAS = [
  { id: "carteira", label: "Carteira" },
  { id: "atividades", label: "Atividades e rotina comercial" },
  { id: "funil", label: "Informações do funil" },
];

export default function Dashboard() {
  const [tema, setTema] = useState("carteira");
  const clientes = useMemo(() => buscarClientes(), []);
  const atividades = useMemo(() => buscarAtividades(), []);
  const progresso = useMemo(() => buscarProgressoTodos(clientes), [clientes]);

  const hoje = hojeISO();
  const [iniSemana, fimSemana] = inicioFimSemana();
  const mesAtual = hoje.slice(0, 7);

  // ── Carteira ──
  const total = clientes.length;
  const ativos = clientes.filter((c) => c.status === "Cliente").length;
  const leads = clientes.filter((c) => c.status === "Lead").length;
  const valorCarteira = clientes.reduce((s, c) => s + Number(c.valor || 0), 0);
  const ganhos = clientes.filter((c) => c.etapa === "Ganhou").length;
  const perdidos = clientes.filter((c) => c.etapa === "Perdeu").length;
  const fechados = ganhos + perdidos;
  const conversao = fechados ? Math.round((ganhos / fechados) * 100) : 0;

  // ── Atividades ──
  const atHoje = atividades.filter((a) => a.data_atividade === hoje).length;
  const atSemana = atividades.filter((a) => a.data_atividade >= iniSemana && a.data_atividade <= fimSemana).length;
  const atMes = atividades.filter((a) => a.data_atividade.startsWith(mesAtual)).length;
  const pendentes = atividades.filter((a) => a.status === "Pendente").length;
  const vencidas = atividades.filter((a) => a.status === "Pendente" && a.data_atividade < hoje).length;

  const porDiaSemana = useMemo(() => {
    const dias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const contagem = dias.map((d) => ({ dia: d, atividades: 0 }));
    atividades.filter((a) => a.data_atividade >= iniSemana && a.data_atividade <= fimSemana).forEach((a) => {
      contagem[new Date(a.data_atividade + "T12:00:00").getDay()].atividades += 1;
    });
    return contagem;
  }, [atividades, iniSemana, fimSemana]);

  const porTipo = useMemo(() => {
    const mapa = {};
    atividades.forEach((a) => { mapa[a.tipo] = (mapa[a.tipo] ?? 0) + 1; });
    return Object.entries(mapa).map(([tipo, qtd]) => ({ tipo, qtd }));
  }, [atividades]);

  // ── Funil ──
  const porEtapa = ETAPAS.map((etapa) => ({ etapa, qtd: clientes.filter((c) => c.etapa === etapa).length })).filter((e) => e.qtd > 0);

  // ── Feedbacks (topo) ──
  const feedbacks = [];
  if (vencidas > 0) feedbacks.push({ tipo: "danger", titulo: "Atividades vencidas", texto: `Você tem ${vencidas} atividade(s) pendente(s) com data já passada. Priorize resolvê-las hoje.` });
  if (atHoje === 0) feedbacks.push({ tipo: "warning", titulo: "Agenda vazia hoje", texto: "Nenhuma atividade programada para hoje. Considere agendar prospecção." });
  const quentes = clientes.filter((c) => c.etapa === "Quente");
  if (quentes.length > 0) feedbacks.push({ tipo: "info", titulo: "Clientes quentes na mesa", texto: `${quentes.length} cliente(s) na etapa Quente: ${quentes.map((c) => c.nome).join(", ")}. Foque no fechamento.` });
  const prontos = progresso.filter((p) => p.progresso >= 0.75);
  if (prontos.length > 0) feedbacks.push({ tipo: "success", titulo: "Prontos para avançar", texto: `${prontos.map((p) => `${p.nome} (${Math.round(p.progresso * 100)}%)`).join(", ")} — checklist quase completo.` });
  if (fechados > 0 && conversao >= 50) feedbacks.push({ tipo: "success", titulo: "Boa taxa de conversão", texto: `Conversão em ${conversao}%. Mantenha o ritmo.` });
  else if (fechados > 0) feedbacks.push({ tipo: "warning", titulo: "Conversão abaixo do ideal", texto: `Conversão em ${conversao}%. Revise os checklists antes de avançar clientes.` });
  if (feedbacks.length === 0) feedbacks.push({ tipo: "info", titulo: "Tudo em ordem", texto: "Nenhum alerta tático no momento." });

  return (
    <div>
      <h1 className="page-title">Dashboard Tático</h1>
      <p className="page-caption">Indicadores comerciais organizados por tema.</p>

      {/* FEEDBACK — topo */}
      <div className="dash-feedback">
        <div className="section-title" style={{ marginBottom: 12 }}>Feedbacks táticos</div>
        <div className="dash-feedback-grid">
          {feedbacks.map((f, i) => (
            <div key={i} className={`feedback-card ${f.tipo}`}>
              <div className="feedback-title">{f.titulo}</div>
              <div className="feedback-text">{f.texto}</div>
            </div>
          ))}
        </div>
      </div>

      {/* SELETOR DE TEMAS */}
      <div className="tema-switch">
        {TEMAS.map((t) => (
          <button key={t.id} className={`tema-btn${tema === t.id ? " active" : ""}`} onClick={() => setTema(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TEMA: CARTEIRA ── */}
      {tema === "carteira" && (
        <div>
          <div className="kpi-grid">
            <KpiCard titulo="Total de clientes" valor={total} />
            <KpiCard titulo="Clientes ativos" valor={ativos} tipo="success" />
            <KpiCard titulo="Leads em aberto" valor={leads} tipo="warning" />
            <KpiCard titulo="Valor da carteira" valor={formatarValor(valorCarteira)} tipo="success" />
          </div>
          <div className="kpi-grid">
            <KpiCard titulo="Ganhos" valor={ganhos} tipo="success" />
            <KpiCard titulo="Perdidos" valor={perdidos} tipo="danger" />
            <KpiCard titulo="Conversão" valor={`${conversao}%`} subtitulo="Ganhos / fechados" />
            <KpiCard titulo="Ticket médio" valor={formatarValor(total ? valorCarteira / total : 0)} />
          </div>

          <div className="section-card">
            <div className="section-title">Distribuição da carteira por etapa</div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={porEtapa} dataKey="qtd" nameKey="etapa" innerRadius={60} outerRadius={100} paddingAngle={3}>
                  {porEtapa.map((e) => <Cell key={e.etapa} fill={COR_ETAPA[e.etapa]} />)}
                </Pie>
                <Tooltip {...TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── TEMA: ATIVIDADES ── */}
      {tema === "atividades" && (
        <div>
          <div className="kpi-grid">
            <KpiCard titulo="Hoje" valor={atHoje} />
            <KpiCard titulo="Nesta semana" valor={atSemana} />
            <KpiCard titulo="No mês" valor={atMes} />
            <KpiCard titulo="Pendentes" valor={pendentes} tipo="warning" />
            <KpiCard titulo="Vencidas" valor={vencidas} tipo="danger" />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20 }}>
            <div className="section-card">
              <div className="section-title">Atividades por dia na semana</div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={porDiaSemana}>
                  <CartesianGrid stroke="rgba(148,163,184,.08)" vertical={false} />
                  <XAxis dataKey="dia" stroke="#7682A0" fontSize={11} />
                  <YAxis stroke="#7682A0" fontSize={11} allowDecimals={false} />
                  <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: "rgba(79,125,255,.08)" }} />
                  <Bar dataKey="atividades" fill="#4F7DFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="section-card">
              <div className="section-title">Atividades por tipo</div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={porTipo} layout="vertical">
                  <CartesianGrid stroke="rgba(148,163,184,.08)" horizontal={false} />
                  <XAxis type="number" stroke="#7682A0" fontSize={11} allowDecimals={false} />
                  <YAxis type="category" dataKey="tipo" stroke="#7682A0" fontSize={11} width={80} />
                  <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: "rgba(79,125,255,.08)" }} />
                  <Bar dataKey="qtd" fill="#6366F1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ── TEMA: FUNIL ── */}
      {tema === "funil" && (
        <div>
          <div className="kpi-grid">
            {ETAPAS.map((etapa) => (
              <KpiCard
                key={etapa}
                titulo={etapa}
                valor={clientes.filter((c) => c.etapa === etapa).length}
                tipo={etapa === "Ganhou" ? "success" : etapa === "Perdeu" ? "danger" : "info"}
              />
            ))}
          </div>

          <div className="section-card">
            <div className="section-title">Clientes por etapa e progresso de checklist</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Cliente</th><th>Segmento</th><th>Valor</th><th>Etapa</th><th>Progresso</th></tr>
                </thead>
                <tbody>
                  {clientes.map((c) => {
                    const p = progresso.find((x) => x.id === c.id);
                    return (
                      <tr key={c.id}>
                        <td>{c.nome}</td>
                        <td>{c.segmento}</td>
                        <td className="mono">{formatarValor(c.valor)}</td>
                        <td><Badge>{c.etapa}</Badge></td>
                        <td>
                          {p ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 140 }}>
                              <div className="progress-bar" style={{ flex: 1 }}>
                                <div style={{ width: `${p.progresso * 100}%`, background: COR_ETAPA[c.etapa] }} />
                              </div>
                              <span className="mono" style={{ fontSize: 11 }}>{Math.round(p.progresso * 100)}%</span>
                            </div>
                          ) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
