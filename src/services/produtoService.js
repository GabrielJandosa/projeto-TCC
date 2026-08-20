// =========================================
// SERVIÇO DE PRODUTOS / ESTOQUE
// -----------------------------------------
// Produto único e genérico — pode representar
// qualquer tipo de item comercializado (equipamento,
// serviço, plano, etc). Cada item de estoque tem um
// serial único e pode ser atribuído a um cliente.
//
// Personalize as listas abaixo (MODELOS_PRODUTO,
// MODALIDADES_PRODUTO, PLANOS) conforme o catálogo
// real do seu negócio.
// =========================================

import { db } from "./storage";

// Modelos/linhas de produto comercializados
export const MODELOS_PRODUTO = [
  "Modelo Básico",
  "Modelo Intermediário",
  "Modelo Avançado",
  "Modelo Premium",
  "Modelo Profissional",
];

// Planos disponíveis para o produto
export const PLANOS = ["Plano 1", "Plano 2", "Plano 3"];

// Modalidade de fornecimento do produto
export const MODALIDADES_PRODUTO = ["Aluguel", "Venda", "Comodato", "Cliente já possui"];

// Status possíveis de um item de estoque
export const STATUS_ESTOQUE = ["Disponível", "Em uso", "Fora do estoque"];

// ── ESTOQUE DE PRODUTOS ──

export function buscarEstoque() {
  const clientes = db.get("clientes");
  return db.get("estoque_produtos").map((m) => ({
    ...m,
    cliente_nome: m.cliente_id ? clientes.find((c) => c.id === m.cliente_id)?.nome ?? "—" : null,
  }));
}

export function cadastrarProduto({ modelo, serial }) {
  const estoque = db.get("estoque_produtos");

  // serial deve ser único
  if (estoque.some((m) => m.serial.toLowerCase() === serial.trim().toLowerCase())) {
    return { erro: "Já existe um produto com este serial." };
  }

  const novo = {
    id: db.nextId("estoque_produtos"),
    modelo,
    serial: serial.trim(),
    status: "Disponível",
    cliente_id: null,
    plano: null,
    modalidade: null,
    motivo_saida: null,
    created_at: new Date().toISOString().slice(0, 10),
  };
  db.set("estoque_produtos", [...estoque, novo]);
  return { ok: true, item: novo };
}

// Atribui um produto a um cliente (fica "Em uso")
export function atribuirProduto(produtoId, clienteId, { plano, modalidade } = {}) {
  db.set(
    "estoque_produtos",
    db.get("estoque_produtos").map((m) =>
      m.id === produtoId
        ? { ...m, cliente_id: clienteId, status: "Em uso", plano: plano ?? m.plano, modalidade: modalidade ?? m.modalidade, motivo_saida: null }
        : m
    )
  );
}

// Libera o produto (volta a Disponível, sem cliente)
export function liberarProduto(produtoId) {
  db.set(
    "estoque_produtos",
    db.get("estoque_produtos").map((m) =>
      m.id === produtoId ? { ...m, cliente_id: null, status: "Disponível", motivo_saida: null } : m
    )
  );
}

// Remove do estoque (troca, defeito) — fica "Fora do estoque" com motivo
export function removerDoEstoque(produtoId, motivo) {
  db.set(
    "estoque_produtos",
    db.get("estoque_produtos").map((m) =>
      m.id === produtoId ? { ...m, status: "Fora do estoque", motivo_saida: motivo, cliente_id: null } : m
    )
  );
}

export function atualizarStatusEstoque(produtoId, status, motivo = null) {
  db.set(
    "estoque_produtos",
    db.get("estoque_produtos").map((m) =>
      m.id === produtoId ? { ...m, status, motivo_saida: status === "Fora do estoque" ? motivo : null } : m
    )
  );
}

// Produtos disponíveis (para atribuir num card)
export function buscarProdutosDisponiveis() {
  return buscarEstoque().filter((m) => m.status === "Disponível");
}

// ── PRODUTOS DO CLIENTE (vários por card) ──
// Estrutura de cada produto atribuído a um cliente:
//   { produto_id, modelo, serial, plano, modalidade }

export function buscarProdutosCliente(cliente) {
  return cliente.produtos ?? [];
}

export function salvarProdutosCliente(clienteId, produtos) {
  db.set(
    "clientes",
    db.get("clientes").map((c) => (c.id === clienteId ? { ...c, produtos } : c))
  );
}

// Adiciona um produto ao cliente e atualiza o estoque
export function adicionarProdutoCliente(clienteId, produto) {
  const clientes = db.get("clientes");
  const cliente = clientes.find((c) => c.id === clienteId);
  if (!cliente) return;

  const produtos = [...(cliente.produtos ?? []), produto];
  salvarProdutosCliente(clienteId, produtos);

  if (produto.produto_id) {
    atribuirProduto(produto.produto_id, clienteId, {
      plano: produto.plano,
      modalidade: produto.modalidade,
    });
  }
}

// Remove um produto do cliente (por índice); libera o item de estoque se for o caso
export function removerProdutoCliente(clienteId, indice) {
  const clientes = db.get("clientes");
  const cliente = clientes.find((c) => c.id === clienteId);
  if (!cliente) return;

  const produtos = [...(cliente.produtos ?? [])];
  const [removido] = produtos.splice(indice, 1);
  salvarProdutosCliente(clienteId, produtos);

  if (removido?.produto_id) {
    liberarProduto(removido.produto_id);
  }
}
