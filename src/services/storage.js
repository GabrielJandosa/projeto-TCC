// =========================================
// CAMADA DE PERSISTÊNCIA — localStorage
// -----------------------------------------
// Para plugar num backend real depois, basta
// reescrever get/set/nextId chamando sua API
// REST (fetch) — as assinaturas dos services
// não mudam.
// =========================================

import { SEED } from "./seed";

const PREFIX = "geocrm:";
// Suba esta versão quando o schema do seed mudar, para repovoar os dados de exemplo.
const SEED_VERSION = "3";

function checarVersao() {
  const atual = localStorage.getItem(PREFIX + "__seed_version");
  if (atual !== SEED_VERSION) {
    // Limpa tabelas derivadas do seed e repovoa
    Object.keys(SEED).forEach((tabela) => localStorage.removeItem(PREFIX + tabela));
    localStorage.setItem(PREFIX + "__seed_version", SEED_VERSION);
  }
}

function get(tabela) {
  checarVersao();
  const raw = localStorage.getItem(PREFIX + tabela);
  if (raw === null) {
    const inicial = SEED[tabela] ?? [];
    localStorage.setItem(PREFIX + tabela, JSON.stringify(inicial));
    return inicial;
  }
  return JSON.parse(raw);
}

function set(tabela, dados) {
  localStorage.setItem(PREFIX + tabela, JSON.stringify(dados));
}

function nextId(tabela) {
  const dados = get(tabela);
  return dados.length ? Math.max(...dados.map((d) => d.id)) + 1 : 1;
}

export const db = { get, set, nextId };
