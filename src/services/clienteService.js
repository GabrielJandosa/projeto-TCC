// =========================================
// SERVIÇO DE CLIENTES
// Espelha services/cliente.py do projeto TCC
// =========================================

import { db } from "./storage";

export const ETAPAS = ["Frio", "Morno", "Quente", "Ganhou", "Perdeu"];

export const COR_ETAPA = {
  Frio: "#4F7DFF",
  Morno: "#F5B544",
  Quente: "#FB6B6B",
  Ganhou: "#10D9A0",
  Perdeu: "#64748B",
};

// BUSCAR TODOS OS CLIENTES (com JOIN de responsável)
export function buscarClientes() {
  const usuarios = db.get("usuarios");
  return db.get("clientes").map((c) => ({
    ...c,
    responsavel_nome: usuarios.find((u) => u.id === c.responsavel_id)?.nome ?? "—",
  }));
}

export function buscarUsuarios() {
  return db.get("usuarios");
}

export function buscarOportunidades() {
  return db.get("oportunidades_mercado");
}

// CADASTRAR CLIENTE
export function cadastrarCliente(dados) {
  const clientes = db.get("clientes");
  const novo = {
    id: db.nextId("clientes"),
    created_at: new Date().toISOString().slice(0, 10),
    status: "Lead",
    ...dados,
  };
  db.set("clientes", [...clientes, novo]);
  return novo;
}

// DELETAR CLIENTE
export function deletarCliente(clienteId) {
  db.set("clientes", db.get("clientes").filter((c) => c.id !== clienteId));
  db.set("checklist_funil", db.get("checklist_funil").filter((c) => c.cliente_id !== clienteId));
}

// ATUALIZAR CLIENTE (telefone, email, valor, etapa, cor)
export function atualizarCliente(clienteId, campos) {
  db.set(
    "clientes",
    db.get("clientes").map((c) => (c.id === clienteId ? { ...c, ...campos } : c))
  );
}

// ATUALIZAR ETAPA + STATUS derivado (mesma regra do TCC)
export function atualizarEtapaCliente(clienteId, etapa) {
  let status = "Lead";
  const campos = { etapa, cor: COR_ETAPA[etapa] };

  if (etapa === "Ganhou") {
    status = "Cliente";
    campos.data_ganho = new Date().toISOString().slice(0, 10);
  } else if (etapa === "Perdeu") {
    status = "Inativo";
  }

  campos.status = status;
  atualizarCliente(clienteId, campos);
}

// Salvar observações do negócio (aba Negócio do card)
export function salvarObservacoes(clienteId, texto) {
  atualizarCliente(clienteId, { observacoes: texto });
}

// Motivos de perda pré-definidos (o usuário pode complementar com texto livre)
export const MOTIVOS_PERDA = [
  "Preço / taxas acima da concorrência",
  "Sem interesse no momento",
  "Fechou com concorrente",
  "Sem retorno / contato perdido",
  "Não tem perfil para o produto",
  "Cliente encerrou operação",
];

// Registra a perda: move para "Perdeu" e grava o motivo
export function registrarPerda(clienteId, motivo, cliente) {
  if (cliente) {
    registrarHistorico(clienteId, "etapa", cliente.etapa, "Perdeu");
    registrarHistorico(clienteId, "motivo_perda", cliente.motivo_perda ?? "", motivo);
  }
  atualizarCliente(clienteId, {
    etapa: "Perdeu",
    status: "Inativo",
    cor: COR_ETAPA.Perdeu,
    motivo_perda: motivo,
  });
}

// HISTÓRICO DE ALTERAÇÕES
export function registrarHistorico(clienteId, campo, valorAntigo, valorNovo, usuarioId = 1) {
  if (String(valorAntigo) === String(valorNovo)) return;
  const hist = db.get("historico_cliente");
  hist.push({
    id: db.nextId("historico_cliente"),
    cliente_id: clienteId,
    campo_alterado: campo,
    valor_antigo: String(valorAntigo),
    valor_novo: String(valorNovo),
    usuario_id: usuarioId,
    created_at: new Date().toISOString(),
  });
  db.set("historico_cliente", hist);
}

export function buscarHistoricoCliente(clienteId) {
  return db
    .get("historico_cliente")
    .filter((h) => h.cliente_id === clienteId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// FLUXO DO FUNIL — próxima etapa (mesmo mapa do mapa.py/agenda.py)
const FLUXO_ETAPA = {
  Frio: "Morno",
  Morno: "Quente",
  Quente: "Ganhou",
  Ganhou: null,
  Perdeu: null,
};

export function obterProximaEtapa(etapaAtual) {
  return FLUXO_ETAPA[etapaAtual] ?? null;
}

// OPORTUNIDADE de mercado a partir do segmento
export function obterOportunidade(segmento, mercado) {
  return mercado.find((m) => m.grupo === segmento)?.oportunidade ?? "-";
}

// QUALIDADE DA CARTEIRA — score ponderado (mesma lógica do mapa.py)
const PESOS_OPORTUNIDADE = { Alta: 4, "Média Alta": 3, "Média": 2, Baixa: 1 };

export function calcularQualidadeCarteira(clientes, mercado) {
  const scores = clientes
    .map((c) => PESOS_OPORTUNIDADE[obterOportunidade(c.segmento, mercado)])
    .filter((s) => s != null);

  const media = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  let rotulo = "Carteira Fraca";
  if (media >= 3.5) rotulo = "Carteira Forte";
  else if (media >= 2) rotulo = "Carteira Média";

  return { media, rotulo };
}

// FORMATAÇÃO R$ (mesma lógica do kanban.py)
export function formatarValor(valor) {
  const n = Number(valor);
  if (Number.isNaN(n)) return "R$ 0,00";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
