import { useState } from "react";
import {
  Briefcase, User, Building2, ListChecks, History as HistoryIcon, Package,
  Navigation, CalendarPlus, X, Phone, Mail, Upload, Trash2, Plus, Search,
} from "lucide-react";
import {
  formatarValor,
  buscarUsuarios,
  buscarOportunidades,
  obterOportunidade,
  salvarObservacoes,
  buscarHistoricoCliente,
} from "../services/clienteService";
import {
  buscarChecklist,
  toggleChecklist,
  obterResumoAtividades,
  CHECKLIST_ETAPAS,
  ETAPAS_COM_CHECKLIST,
} from "../services/checklistService";
import { buscarAtividadesPorCliente, COR_PRIORIDADE, COR_CONCLUIDA } from "../services/agendaService";
import {
  buscarProdutosCliente,
  adicionarProdutoCliente,
  removerProdutoCliente,
  buscarProdutosDisponiveis,
  PLANOS,
  MODALIDADES_PRODUTO,
} from "../services/produtoService";
import { gerarLinkGoogleMaps } from "../services/geoService";
import Badge from "./Badge";

const ABAS = [
  { id: "negocio", label: "Negócio", icon: Briefcase },
  { id: "pessoa", label: "Pessoa", icon: User },
  { id: "empresa", label: "Empresa", icon: Building2 },
  { id: "produtos", label: "Produtos", icon: Package },
  { id: "atividades", label: "Atividades", icon: ListChecks },
  { id: "historico", label: "Histórico", icon: HistoryIcon },
];

const COR_TEMPERATURA = { Frio: "#4F7DFF", Morno: "#F5B544", Quente: "#FB6B6B" };

export default function CardCliente({ cliente, onClose, onEditar, onAbrirAgenda, refresh }) {
  const [aba, setAba] = useState("negocio");
  const usuarios = buscarUsuarios();
  const mercado = buscarOportunidades();
  const responsavel = usuarios.find((u) => u.id === cliente.responsavel_id)?.nome ?? "—";
  const linkMaps = gerarLinkGoogleMaps(cliente);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="card-cliente" onClick={(e) => e.stopPropagation()}>
        {/* Cabeçalho */}
        <div className="cc-header">
          <div>
            <div className="cc-nome">{cliente.nome}</div>
            <div className="cc-sub">
              <Badge>{cliente.etapa}</Badge> <Badge>{cliente.status}</Badge>
              <span className="cc-seg">{cliente.segmento}</span>
            </div>
          </div>
          <button className="cc-close" onClick={onClose}><X size={18} /></button>
        </div>

        {/* Abas */}
        <div className="cc-tabs">
          {ABAS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`cc-tab${aba === id ? " active" : ""}`}
              onClick={() => setAba(id)}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        <div className="cc-body">
          {aba === "negocio" && (
            <AbaNegocio cliente={cliente} responsavel={responsavel} mercado={mercado} refresh={refresh} />
          )}
          {aba === "pessoa" && <AbaPessoa cliente={cliente} />}
          {aba === "empresa" && <AbaEmpresa cliente={cliente} mercado={mercado} />}
          {aba === "produtos" && <AbaProdutos cliente={cliente} refresh={refresh} />}
          {aba === "atividades" && <AbaAtividades cliente={cliente} refresh={refresh} />}
          {aba === "historico" && <AbaHistorico cliente={cliente} />}
        </div>

        {/* Rodapé com ações */}
        <div className="cc-footer">
          {linkMaps && (
            <a href={linkMaps} target="_blank" rel="noreferrer" style={{ textDecoration: "none", flex: 1 }}>
              <button style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Navigation size={14} /> Ir para o local
              </button>
            </a>
          )}
          {onAbrirAgenda && (
            <button className="ghost" onClick={onAbrirAgenda} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CalendarPlus size={14} /> Agenda
            </button>
          )}
          {onEditar && <button className="ghost" onClick={onEditar}>Editar</button>}
        </div>
      </div>
    </div>
  );
}

// ── ABA NEGÓCIO ──
function AbaNegocio({ cliente, responsavel, mercado, refresh }) {
  const [obs, setObs] = useState(cliente.observacoes ?? "");
  const [salvo, setSalvo] = useState(false);
  const resumo = obterResumoAtividades(cliente.id, cliente.etapa);

  function salvar() {
    salvarObservacoes(cliente.id, obs);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 1800);
    refresh?.();
  }

  return (
    <div>
      <div className="cc-grid">
        <Campo label="Estabelecimento" valor={cliente.nome} />
        <Campo label="Responsável" valor={responsavel} />
        <Campo label="Segmento" valor={cliente.segmento} />
        <Campo label="Oportunidade" valor={obterOportunidade(cliente.segmento, mercado)} />
        <Campo label="Valor do negócio" valor={formatarValor(cliente.valor)} destaque />
        <Campo
          label="Dia que ganhou"
          valor={cliente.data_ganho ? new Date(cliente.data_ganho + "T12:00:00").toLocaleDateString("pt-BR") : "—"}
        />
      </div>

      {/* Próxima atividade */}
      <div className="cc-proxima">
        <div className="cc-proxima-label">Próxima atividade</div>
        <div className="cc-proxima-texto">{resumo.proxima_atividade}</div>
        {cliente.etapa in CHECKLIST_ETAPAS && (
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div style={{ width: `${resumo.progresso * 100}%`, background: COR_TEMPERATURA[cliente.etapa] ?? "var(--accent)" }} />
          </div>
        )}
      </div>

      {/* Observações centralizado */}
      <div className="cc-obs-wrap">
        <div className="cc-obs-titulo">Observações</div>
        <textarea
          className="cc-obs"
          rows={4}
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          placeholder="Escreva observações sobre este negócio..."
        />
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <button onClick={salvar}>{salvo ? "Salvo!" : "Salvar observações"}</button>
        </div>
      </div>
    </div>
  );
}

// ── ABA PESSOA (responsável/contato) ──
function AbaPessoa({ cliente }) {
  return (
    <div>
      <div className="cc-pessoa-head">
        <div className="cc-avatar">{(cliente.contato_nome ?? "?").charAt(0)}</div>
        <div>
          <div className="cc-pessoa-nome">{cliente.contato_nome ?? "—"}</div>
          <div className="cc-pessoa-cargo">{cliente.contato_cargo ?? "—"}</div>
        </div>
      </div>
      <div className="cc-grid">
        <Campo label="Telefone" valor={cliente.contato_telefone ?? cliente.telefone} icon={Phone} />
        <Campo label="E-mail" valor={cliente.contato_email ?? cliente.email} icon={Mail} />
      </div>
    </div>
  );
}

// ── ABA EMPRESA ──
function AbaEmpresa({ cliente, mercado }) {
  return (
    <div className="cc-grid">
      <Campo label="Razão social" valor={cliente.razao_social} />
      <Campo label="CNPJ" valor={cliente.cnpj} mono />
      <Campo label="Ramo" valor={cliente.ramo} />
      <Campo label="Funcionários" valor={cliente.funcionarios} />
      <Campo label="Segmento" valor={cliente.segmento} />
      <Campo label="Oportunidade" valor={obterOportunidade(cliente.segmento, mercado)} />
      <Campo label="Telefone" valor={cliente.telefone} />
      <Campo label="E-mail" valor={cliente.email} />
      <Campo label="Endereço" valor={cliente.endereco} span2 />
      <Campo label="Cidade / UF" valor={`${cliente.cidade} / ${cliente.uf}`} />
      <Campo label="CEP" valor={cliente.cep} mono />
    </div>
  );
}

// ── ABA ATIVIDADES (checklist clicável por temperatura ativa: Frio/Morno/Quente) ──
function AbaAtividades({ cliente, refresh }) {
  const [, setLocal] = useState(0);
  const rerender = () => setLocal((v) => v + 1);
  const atividades = buscarAtividadesPorCliente(cliente.id);

  return (
    <div>
      {/* Checklist por temperatura — agora clicável */}
      {ETAPAS_COM_CHECKLIST.map((etapa) => {
        const checklist = buscarChecklist(cliente.id, etapa);
        const feitos = checklist.filter((i) => i.concluido).length;
        return (
          <div key={etapa} className="cc-temp-bloco">
            <div className="cc-temp-head">
              <span className="cc-temp-dot" style={{ background: COR_TEMPERATURA[etapa] }} />
              <span className="cc-temp-nome">{etapa}</span>
              <span className="cc-temp-cont">{feitos}/{checklist.length}</span>
            </div>
            {checklist.map((item) => (
              <label key={item.index} className={`cc-check-item${item.concluido ? " done" : ""}`}>
                <input
                  type="checkbox"
                  checked={item.concluido}
                  onChange={(e) => {
                    toggleChecklist(cliente.id, etapa, item.index, e.target.checked);
                    rerender();
                    refresh?.();
                  }}
                />
                <span>{item.texto}</span>
              </label>
            ))}
          </div>
        );
      })}

      {/* Campo de envio de arquivos (visual, ainda não funcional) */}
      <div className="cc-upload">
        <div className="cc-upload-label">Documentos do cliente</div>
        <button className="cc-upload-btn" type="button" title="Em breve">
          <Upload size={16} /> Enviar arquivos
        </button>
        <div className="cc-upload-hint">PDF, imagens ou planilhas (em breve)</div>
      </div>

      {/* Atividades agendadas na agenda */}
      <div className="cc-temp-bloco" style={{ marginTop: 20 }}>
        <div className="cc-temp-head">
          <span className="cc-temp-nome">Atividades agendadas</span>
          <span className="cc-temp-cont">{atividades.length}</span>
        </div>
        {atividades.length === 0 ? (
          <div className="cc-vazio">Nenhuma atividade agendada.</div>
        ) : (
          atividades.map((a) => {
            const cor = a.status === "Concluída" ? COR_CONCLUIDA : COR_PRIORIDADE[a.prioridade] ?? "var(--accent)";
            return (
              <div key={a.id} className="cc-ativ-linha">
                <span className="cc-ativ-dot" style={{ background: cor }} />
                <div style={{ flex: 1 }}>
                  <div className="cc-ativ-titulo">{a.titulo}</div>
                  <div className="cc-ativ-meta">
                    {new Date(a.data_atividade + "T12:00:00").toLocaleDateString("pt-BR")} {a.hora} • {a.tipo}
                  </div>
                </div>
                <Badge>{a.status}</Badge>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ── ABA PRODUTOS (vários produtos por card) ──
function AbaProdutos({ cliente, refresh }) {
  const [, setLocal] = useState(0);
  const rerender = () => setLocal((v) => v + 1);
  const [adicionando, setAdicionando] = useState(false);

  const produtos = buscarProdutosCliente(cliente);

  function remover(indice) {
    removerProdutoCliente(cliente.id, indice);
    rerender();
    refresh?.();
  }

  return (
    <div>
      {produtos.length === 0 ? (
        <div className="cc-vazio">Nenhum produto atribuído a este cliente.</div>
      ) : (
        <div className="cc-prod-lista">
          {produtos.map((p, i) => (
            <div key={i} className="cc-prod-item">
              <div className="cc-prod-icone"><Package size={16} /></div>
              <div style={{ flex: 1 }}>
                <div className="cc-prod-tipo">{p.modelo}</div>
                <div className="cc-prod-detalhe">
                  <span className="mono">{p.serial}</span> • {p.plano} • {p.modalidade}
                </div>
              </div>
              <button className="cc-prod-remover" onClick={() => remover(i)} title="Remover produto">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {adicionando ? (
        <FormAdicionarProduto
          cliente={cliente}
          onSalvar={(produto) => {
            adicionarProdutoCliente(cliente.id, produto);
            setAdicionando(false);
            rerender();
            refresh?.();
          }}
          onCancelar={() => setAdicionando(false)}
        />
      ) : (
        <button className="cc-prod-add" onClick={() => setAdicionando(true)}>
          <Plus size={15} /> Adicionar produto
        </button>
      )}
    </div>
  );
}

function FormAdicionarProduto({ cliente, onSalvar, onCancelar }) {
  const disponiveis = buscarProdutosDisponiveis();

  const [produtoId, setProdutoId] = useState(disponiveis[0]?.id ?? "");
  const [buscaSerial, setBuscaSerial] = useState("");
  const [plano, setPlano] = useState(PLANOS[0]);
  const [modalidade, setModalidade] = useState(MODALIDADES_PRODUTO[0]);
  const [erro, setErro] = useState("");

  function salvar() {
    // "Cliente já possui" não precisa vir do estoque
    if (modalidade !== "Cliente já possui") {
      // resolve o produto efetivamente selecionado (respeitando o filtro de busca)
      const filtrados = disponiveis.filter((m) =>
        `${m.modelo} ${m.serial}`.toLowerCase().includes(buscaSerial.toLowerCase())
      );
      const idEfetivo = filtrados.some((m) => m.id === Number(produtoId))
        ? Number(produtoId)
        : filtrados[0]?.id;
      const item = disponiveis.find((m) => m.id === idEfetivo);
      if (!item) { setErro("Selecione um produto do estoque (ou use 'Cliente já possui')."); return; }
      onSalvar({
        produto_id: item.id,
        modelo: item.modelo,
        serial: item.serial,
        plano,
        modalidade,
      });
    } else {
      onSalvar({ produto_id: null, modelo: "Produto próprio do cliente", serial: "—", plano, modalidade });
    }
  }

  return (
    <div className="cc-prod-form">
      <div className="form-row">
        <label className="field-label">Modalidade</label>
        <select value={modalidade} onChange={(e) => setModalidade(e.target.value)}>
          {MODALIDADES_PRODUTO.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>
      {modalidade !== "Cliente já possui" && (
        <div className="form-row">
          <label className="field-label">Produto (estoque disponível)</label>
          {disponiveis.length === 0 ? (
            <div className="feedback-card warning"><div className="feedback-text">Nenhum produto disponível no estoque.</div></div>
          ) : (
            <>
              <div className="cc-serial-busca">
                <Search size={14} className="cc-serial-icone" />
                <input
                  value={buscaSerial}
                  onChange={(e) => setBuscaSerial(e.target.value)}
                  placeholder="Pesquisar por serial ou modelo..."
                />
              </div>
              {(() => {
                const filtrados = disponiveis.filter((m) =>
                  `${m.modelo} ${m.serial}`.toLowerCase().includes(buscaSerial.toLowerCase())
                );
                if (filtrados.length === 0) {
                  return <div className="cc-serial-vazio">Nenhum produto encontrado para "{buscaSerial}".</div>;
                }
                return (
                  <select
                    value={filtrados.some((m) => m.id === Number(produtoId)) ? produtoId : filtrados[0].id}
                    onChange={(e) => setProdutoId(e.target.value)}
                    size={Math.min(filtrados.length, 5)}
                    className="cc-serial-select"
                  >
                    {filtrados.map((m) => (
                      <option key={m.id} value={m.id}>{m.modelo} — {m.serial}</option>
                    ))}
                  </select>
                );
              })()}
            </>
          )}
        </div>
      )}
      <div className="form-row">
        <label className="field-label">Plano</label>
        <select value={plano} onChange={(e) => setPlano(e.target.value)}>
          {PLANOS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={salvar}>Adicionar</button>
        <button className="ghost" onClick={onCancelar}>Cancelar</button>
      </div>
    </div>
  );
}

// ── ABA HISTÓRICO ──
function AbaHistorico({ cliente }) {
  const historico = buscarHistoricoCliente(cliente.id);

  if (historico.length === 0) {
    return <div className="cc-vazio">Nenhuma alteração registrada ainda.</div>;
  }

  return (
    <div className="cc-timeline">
      {historico.map((h) => (
        <div key={h.id} className="cc-tl-item">
          <div className="cc-tl-dot" />
          <div>
            <div className="cc-tl-campo">{h.campo_alterado}</div>
            <div className="cc-tl-mudanca">{h.valor_antigo || "—"} → {h.valor_novo}</div>
            <div className="cc-tl-data mono">{new Date(h.created_at).toLocaleString("pt-BR")}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Campo({ label, valor, destaque, mono, span2, icon: Icon }) {
  return (
    <div className={`cc-campo${span2 ? " span2" : ""}`}>
      <div className="cc-campo-label">{label}</div>
      <div className={`cc-campo-valor${destaque ? " destaque" : ""}${mono ? " mono" : ""}`}>
        {Icon && <Icon size={13} style={{ marginRight: 5, verticalAlign: "middle", opacity: 0.6 }} />}
        {valor || "—"}
      </div>
    </div>
  );
}
