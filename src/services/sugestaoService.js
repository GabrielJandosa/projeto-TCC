// =========================================
// SUGESTÃO INTELIGENTE DE ATIVIDADE
// Espelha as funções de sugestão do agenda.py:
// inferir_tipo_atividade, inferir_prioridade_por_etapa,
// obter_resumo_cliente_para_sugestao, gerar_sugestao_aleatoria
// =========================================

import { buscarChecklist, CHECKLIST_ETAPAS } from "./checklistService";
import { obterProximaEtapa } from "./clienteService";

// Inferência de tipo por palavra-chave do texto, com fallback por etapa
export function inferirTipoAtividade(texto, etapa) {
  const t = String(texto).toLowerCase();

  if (t.includes("ligação") || t.includes("ligar") || t.includes("contato")) return "Ligação";
  if (t.includes("visita")) return "Visita";
  if (t.includes("proposta")) return "Proposta";
  if (t.includes("pós") || t.includes("pos")) return "Pós-venda";
  if (t.includes("reativ")) return "Reativação";

  const porEtapa = {
    Frio: "Ligação",
    Morno: "Follow-up",
    Quente: "Proposta",
    Ganhou: "Pós-venda",
    Perdeu: "Reativação",
  };
  return porEtapa[etapa] ?? "Follow-up";
}

export function inferirPrioridadePorEtapa(etapa) {
  const mapa = {
    Quente: "Alta",
    Morno: "Média",
    Frio: "Normal",
    Ganhou: "Normal",
    Perdeu: "Baixa",
  };
  return mapa[etapa] ?? "Normal";
}

// Ação padrão quando a etapa não tem checklist (Ganhou/Perdeu)
const ACAO_PADRAO = {
  Frio: "Realizar primeiro contato comercial",
  Morno: "Aprofundar relacionamento com o cliente",
  Quente: "Agendar follow-up da proposta",
  Ganhou: "Agendar contato de pós-venda",
  Perdeu: "Tentar reativação futura",
};

export function obterResumoClienteParaSugestao(cliente) {
  const clienteId = cliente.id;
  const nome = cliente.nome ?? "";
  const etapa = cliente.etapa ?? "";
  const proximaEtapa = obterProximaEtapa(etapa);

  const montar = (proximaAtividade, progresso, concluidos, total) => ({
    cliente_id: clienteId,
    cliente_nome: nome,
    etapa,
    proxima_etapa: proximaEtapa,
    proxima_atividade: proximaAtividade,
    progresso,
    progresso_pct: `${Math.round(progresso * 100)}%`,
    concluidos,
    total,
    tipo: inferirTipoAtividade(proximaAtividade, etapa),
    prioridade: inferirPrioridadePorEtapa(etapa),
  });

  if (!(etapa in CHECKLIST_ETAPAS)) {
    const acao = ACAO_PADRAO[etapa] ?? "Realizar acompanhamento comercial";
    return montar(acao, 0, 0, 0);
  }

  const checklist = buscarChecklist(clienteId, etapa);
  const total = checklist.length;

  if (total === 0) {
    return montar("Realizar acompanhamento comercial", 0, 0, 0);
  }

  const concluidos = checklist.filter((i) => i.concluido).length;
  const pendentes = checklist.filter((i) => !i.concluido);
  const progresso = concluidos / total;

  let proximaAtividade;
  if (pendentes.length) {
    proximaAtividade = pendentes[0].texto;
  } else if (proximaEtapa) {
    proximaAtividade = `Cliente pronto para avançar para ${proximaEtapa}`;
  } else {
    proximaAtividade = "Todas as atividades da etapa foram concluídas";
  }

  return montar(proximaAtividade, progresso, concluidos, total);
}

export function gerarSugestaoAleatoria(clientes) {
  const validos = clientes.filter((c) => c.etapa);
  if (!validos.length) return null;

  const cliente = validos[Math.floor(Math.random() * validos.length)];
  return obterResumoClienteParaSugestao(cliente);
}

// Monta o prefill do modal de nova atividade a partir da sugestão
export function montarPrefillSugestao(sugestao, dataSelecionada) {
  const descricao =
    `Cliente sugerido automaticamente pelo Horizon CRM.\n\n` +
    `Cliente: ${sugestao.cliente_nome}\n` +
    `Etapa atual: ${sugestao.etapa}\n` +
    `Próxima etapa: ${sugestao.proxima_etapa ?? "-"}\n` +
    `Progresso da etapa: ${sugestao.progresso_pct}\n` +
    `Atividades concluídas: ${sugestao.concluidos} de ${sugestao.total}\n\n` +
    `Próxima atividade sugerida: ${sugestao.proxima_atividade}`;

  return {
    titulo: sugestao.proxima_atividade,
    descricao,
    tipo: sugestao.tipo,
    prioridade: sugestao.prioridade,
    cliente_id: sugestao.cliente_id,
    data_atividade: dataSelecionada,
    hora: "09:00",
  };
}
