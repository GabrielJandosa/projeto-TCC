// =========================================
// SERVIÇO DE AGENDA
// Espelha services/agenda_service.py
// =========================================

import { db } from "./storage";

export const TIPOS = ["Ligação", "Visita", "Follow-up", "Proposta", "Pós-venda", "Reativação"];
export const PRIORIDADES = ["Baixa", "Normal", "Média", "Alta"];
export const STATUS_LIST = ["Pendente", "Concluída"];

export const COR_PRIORIDADE = {
  Baixa: "#64748B",
  Normal: "#4F7DFF",
  Média: "#F5B544",
  Alta: "#FB6B6B",
};
export const COR_CONCLUIDA = "#10D9A0";

export function buscarAtividades() {
  const clientes = db.get("clientes");
  return db
    .get("atividades_agenda")
    .map((a) => {
      const cliente = clientes.find((c) => c.id === a.cliente_id);
      return {
        ...a,
        cliente_nome: cliente?.nome ?? null,
        cliente_segmento: cliente?.segmento ?? null,
      };
    })
    .sort((a, b) =>
      (a.data_atividade + a.hora).localeCompare(b.data_atividade + b.hora)
    );
}

export function buscarAtividadesPorCliente(clienteId) {
  return buscarAtividades()
    .filter((a) => a.cliente_id === clienteId)
    .sort((a, b) => (a.data_atividade + (a.hora ?? "")).localeCompare(b.data_atividade + (b.hora ?? "")));
}

export function cadastrarAtividade(dados) {  const atividades = db.get("atividades_agenda");
  const nova = {
    id: db.nextId("atividades_agenda"),
    status: "Pendente",
    ...dados,
  };
  db.set("atividades_agenda", [...atividades, nova]);
  return nova;
}

export function concluirAtividade(atividadeId) {
  db.set(
    "atividades_agenda",
    db.get("atividades_agenda").map((a) =>
      a.id === atividadeId ? { ...a, status: "Concluída" } : a
    )
  );
}

export function atualizarAtividade(atividadeId, campos) {
  db.set(
    "atividades_agenda",
    db.get("atividades_agenda").map((a) =>
      a.id === atividadeId ? { ...a, ...campos } : a
    )
  );
}

export function deletarAtividade(atividadeId) {
  db.set(
    "atividades_agenda",
    db.get("atividades_agenda").filter((a) => a.id !== atividadeId)
  );
}
