// =========================================
// SERVIÇO DE CHECKLIST DO FUNIL
// Espelha services/checklist_service.py
// =========================================

import { db } from "./storage";

export const CHECKLIST_ETAPAS = {
  Frio: [
    "Primeiro contato",
    "Envio de material comercial",
    "Identificar produto atual",
    "Agendar próximo contato",
  ],
  Morno: [
    "Coletar dados de faturamento",
    "Coletar taxas atuais",
    "Identificar principal necessidade do cliente",
    "Montar proposta",
    "Agendar follow-up",
  ],
  Quente: [
    "Realizar negociação final",
    "Receber documentos",
    "Ativar cliente",
    "Agendar retorno de manutenção",
  ],
};

export function buscarChecklist(clienteId, etapa) {
  const registros = db.get("checklist_funil");
  const itens = CHECKLIST_ETAPAS[etapa] ?? [];

  return itens.map((texto, i) => {
    const reg = registros.find(
      (r) => r.cliente_id === clienteId && r.etapa === etapa && r.item_index === i
    );
    return { index: i, texto, concluido: reg ? Boolean(reg.concluido) : false };
  });
}

// UPSERT (mesma semântica do ON CONFLICT DO UPDATE)
export function toggleChecklist(clienteId, etapa, itemIndex, concluido) {
  const registros = db.get("checklist_funil");
  const idx = registros.findIndex(
    (r) => r.cliente_id === clienteId && r.etapa === etapa && r.item_index === itemIndex
  );

  if (idx >= 0) {
    registros[idx] = { ...registros[idx], concluido, updated_at: new Date().toISOString() };
  } else {
    registros.push({
      id: db.nextId("checklist_funil"),
      cliente_id: clienteId,
      etapa,
      item_index: itemIndex,
      concluido,
      updated_at: new Date().toISOString(),
    });
  }
  db.set("checklist_funil", registros);
}

export function calcularProgresso(clienteId, etapa) {
  const checklist = buscarChecklist(clienteId, etapa);
  if (!checklist.length) return 0;
  return checklist.filter((i) => i.concluido).length / checklist.length;
}

// Ordem das etapas que possuem checklist
export const ETAPAS_COM_CHECKLIST = ["Frio", "Morno", "Quente"];

// Uma etapa está completa quando tem checklist e todos os itens estão concluídos
export function etapaCompleta(clienteId, etapa) {
  if (!(etapa in CHECKLIST_ETAPAS)) return true; // etapas sem checklist não bloqueiam
  const checklist = buscarChecklist(clienteId, etapa);
  return checklist.length > 0 && checklist.every((i) => i.concluido);
}

// Todas as etapas de checklist (Frio, Morno, Quente) concluídas?
// Regra para permitir marcar "Ganhou".
export function todasEtapasAnterioresCompletas(clienteId) {
  return ETAPAS_COM_CHECKLIST.every((et) => etapaCompleta(clienteId, et));
}

// Marca TODOS os itens de TODAS as etapas de checklist como concluídos.
// Usado ao Ganhar: ganhar implica que todas as atividades foram concluídas.
export function concluirTodasAtividades(clienteId) {
  ETAPAS_COM_CHECKLIST.forEach((etapa) => {
    const itens = CHECKLIST_ETAPAS[etapa] ?? [];
    itens.forEach((_, i) => toggleChecklist(clienteId, etapa, i, true));
  });
}

// Progresso de todos os clientes (usado no dashboard/mapa)
export function buscarProgressoTodos(clientes) {
  return clientes
    .filter((c) => c.etapa in CHECKLIST_ETAPAS)
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      etapa_atual: c.etapa,
      progresso: calcularProgresso(c.id, c.etapa),
    }));
}

const FLUXO_ETAPA = {
  Frio: "Morno",
  Morno: "Quente",
  Quente: "Ganhou",
  Ganhou: null,
  Perdeu: null,
};

// RESUMO DE ATIVIDADES — próxima atividade + progresso da etapa
// (espelha obter_resumo_atividades do mapa.py)
export function obterResumoAtividades(clienteId, etapa) {
  const proximaEtapa = FLUXO_ETAPA[etapa] ?? null;

  if (!(etapa in CHECKLIST_ETAPAS)) {
    return {
      progresso: 0,
      progresso_pct: "0%",
      proxima_atividade: "Não há atividades cadastradas para esta etapa.",
      concluidos: 0,
      total: 0,
      proxima_etapa: proximaEtapa,
    };
  }

  const checklist = buscarChecklist(clienteId, etapa);
  const total = checklist.length;
  const concluidos = checklist.filter((i) => i.concluido).length;
  const pendentes = checklist.filter((i) => !i.concluido);

  const proximaAtividade = pendentes.length
    ? pendentes[0].texto
    : "Todas as atividades da etapa foram concluídas.";

  const progresso = total ? concluidos / total : 0;

  return {
    progresso,
    progresso_pct: `${Math.round(progresso * 100)}%`,
    proxima_atividade: proximaAtividade,
    concluidos,
    total,
    proxima_etapa: proximaEtapa,
  };
}
