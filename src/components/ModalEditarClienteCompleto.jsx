import { useState } from "react";
import {
  atualizarCliente,
  registrarHistorico,
  buscarUsuarios,
  buscarOportunidades,
} from "../services/clienteService";
import Modal from "./Modal";

// Edita TODOS os dados do cliente (exceto etapa, que é regida pelo funil/checklist)
export default function ModalEditarClienteCompleto({ cliente, onClose, refresh }) {
  const usuarios = buscarUsuarios();
  const segmentos = [...new Set(buscarOportunidades().map((m) => m.grupo))].sort();

  const [form, setForm] = useState({
    nome: cliente.nome ?? "",
    segmento: cliente.segmento ?? segmentos[0],
    valor: cliente.valor ?? 0,
    telefone: cliente.telefone ?? "",
    email: cliente.email ?? "",
    responsavel_id: cliente.responsavel_id ?? usuarios[0]?.id,
    // Pessoa
    contato_nome: cliente.contato_nome ?? "",
    contato_cargo: cliente.contato_cargo ?? "",
    contato_telefone: cliente.contato_telefone ?? "",
    contato_email: cliente.contato_email ?? "",
    // Empresa
    razao_social: cliente.razao_social ?? "",
    cnpj: cliente.cnpj ?? "",
    ramo: cliente.ramo ?? "",
    funcionarios: cliente.funcionarios ?? "",
    endereco: cliente.endereco ?? "",
    cidade: cliente.cidade ?? "",
    uf: cliente.uf ?? "",
    cep: cliente.cep ?? "",
  });

  const campo = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function salvar() {
    // registra histórico dos campos principais que mudaram
    ["nome", "segmento", "valor", "telefone", "email"].forEach((k) => {
      registrarHistorico(cliente.id, k, cliente[k], form[k]);
    });

    atualizarCliente(cliente.id, {
      ...form,
      valor: Number(form.valor),
      responsavel_id: Number(form.responsavel_id),
      funcionarios: form.funcionarios === "" ? null : Number(form.funcionarios),
    });
    refresh?.();
    onClose();
  }

  return (
    <Modal titulo={`Editar cliente — ${cliente.nome}`} onClose={onClose}>
      <div className="edit-secao">Negócio</div>
      <div className="form-grid">
        <div className="form-row" style={{ gridColumn: "1 / -1" }}>
          <label className="field-label">Estabelecimento</label>
          <input value={form.nome} onChange={campo("nome")} />
        </div>
        <div className="form-row">
          <label className="field-label">Segmento</label>
          <select value={form.segmento} onChange={campo("segmento")}>
            {segmentos.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-row">
          <label className="field-label">Valor (R$)</label>
          <input type="number" step="0.01" value={form.valor} onChange={campo("valor")} />
        </div>
        <div className="form-row">
          <label className="field-label">Responsável</label>
          <select value={form.responsavel_id} onChange={campo("responsavel_id")}>
            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="edit-secao">Pessoa (contato)</div>
      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Nome do contato</label>
          <input value={form.contato_nome} onChange={campo("contato_nome")} />
        </div>
        <div className="form-row">
          <label className="field-label">Cargo</label>
          <input value={form.contato_cargo} onChange={campo("contato_cargo")} />
        </div>
        <div className="form-row">
          <label className="field-label">Telefone do contato</label>
          <input value={form.contato_telefone} onChange={campo("contato_telefone")} />
        </div>
        <div className="form-row">
          <label className="field-label">E-mail do contato</label>
          <input value={form.contato_email} onChange={campo("contato_email")} />
        </div>
      </div>

      <div className="edit-secao">Empresa</div>
      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Razão social</label>
          <input value={form.razao_social} onChange={campo("razao_social")} />
        </div>
        <div className="form-row">
          <label className="field-label">CNPJ</label>
          <input value={form.cnpj} onChange={campo("cnpj")} />
        </div>
        <div className="form-row">
          <label className="field-label">Ramo</label>
          <input value={form.ramo} onChange={campo("ramo")} />
        </div>
        <div className="form-row">
          <label className="field-label">Funcionários</label>
          <input type="number" value={form.funcionarios} onChange={campo("funcionarios")} />
        </div>
        <div className="form-row">
          <label className="field-label">Telefone</label>
          <input value={form.telefone} onChange={campo("telefone")} />
        </div>
        <div className="form-row">
          <label className="field-label">E-mail</label>
          <input value={form.email} onChange={campo("email")} />
        </div>
        <div className="form-row" style={{ gridColumn: "1 / -1" }}>
          <label className="field-label">Endereço</label>
          <input value={form.endereco} onChange={campo("endereco")} />
        </div>
        <div className="form-row">
          <label className="field-label">Cidade</label>
          <input value={form.cidade} onChange={campo("cidade")} />
        </div>
        <div className="form-row">
          <label className="field-label">UF</label>
          <input value={form.uf} onChange={campo("uf")} maxLength={2} />
        </div>
        <div className="form-row">
          <label className="field-label">CEP</label>
          <input value={form.cep} onChange={campo("cep")} />
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <button onClick={salvar}>Salvar alterações</button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
