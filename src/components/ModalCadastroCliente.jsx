import { useState } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { Search, MapPin, Check } from "lucide-react";
import {
  cadastrarCliente,
  buscarOportunidades,
  buscarUsuarios,
  ETAPAS,
  COR_ETAPA,
} from "../services/clienteService";
import { buscarDadosPorCep, buscarCoordenadas } from "../services/geoService";
import { criarPinIcon } from "./pinIcon";
import Modal from "./Modal";

// Cadastro de cliente via CEP, em 2 passos:
//   1) Buscar CEP  -> mostra endereço + mini-mapa para conferência
//   2) Cadastrar   -> só habilita depois de conferir
export default function ModalCadastroCliente({ onClose, refresh }) {
  const segmentosUnicos = [...new Set(buscarOportunidades().map((m) => m.grupo))].sort();
  const usuarios = buscarUsuarios();

  const [form, setForm] = useState({
    nome: "", telefone: "", email: "", cep: "", valor: 0,
    segmento: segmentosUnicos[0] ?? "Não informado",
    etapa: "Frio", responsavel_id: usuarios[0]?.id ?? 1,
    contato_nome: "", contato_cargo: "",
  });

  // resultado da busca de CEP (null = ainda não buscou)
  const [local, setLocal] = useState(null); // { endereco, cidade, uf, lat, lng, preciso }
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const campo = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (k === "cep") { setLocal(null); setErro(""); } // mudou o CEP: precisa buscar de novo
  };

  async function buscarCep() {
    setErro("");
    if (!form.cep.trim()) { setErro("Informe o CEP."); return; }
    setBuscando(true);

    const dados = await buscarDadosPorCep(form.cep);
    if (!dados) {
      setErro("CEP inválido ou não encontrado.");
      setBuscando(false);
      return;
    }

    const geo = await buscarCoordenadas({
      cep: dados.cep, logradouro: dados.logradouro, bairro: dados.bairro,
      cidade: dados.cidade, uf: dados.uf, endereco: dados.endereco,
    });

    setLocal({
      endereco: dados.endereco,
      logradouro: dados.logradouro,
      bairro: dados.bairro,
      cidade: dados.cidade,
      uf: dados.uf,
      lat: geo.lat,
      lng: geo.lng,
      preciso: geo.preciso,
    });
    setBuscando(false);
  }

  async function cadastrar() {
    if (!form.nome.trim()) { setErro("Informe o nome do cliente."); return; }
    if (!local) { setErro("Busque o CEP e confira o endereço antes de cadastrar."); return; }
    if (local.lat == null) { setErro("Não foi possível localizar o endereço no mapa."); return; }

    setSalvando(true);
    cadastrarCliente({
      nome: form.nome, segmento: form.segmento, valor: Number(form.valor),
      telefone: form.telefone, email: form.email, cep: form.cep,
      endereco: local.endereco, cidade: local.cidade, uf: local.uf,
      lat: local.lat, lng: local.lng,
      responsavel_id: Number(form.responsavel_id),
      etapa: form.etapa, cor: COR_ETAPA[form.etapa],
      contato_nome: form.contato_nome, contato_cargo: form.contato_cargo,
      contato_telefone: form.telefone, contato_email: form.email,
      observacoes: "", data_ganho: null, produtos: [],
    });
    setSalvando(false);
    refresh?.();
    onClose();
  }

  return (
    <Modal titulo="Cadastrar novo cliente" onClose={onClose}>
      <div className="form-row">
        <label className="field-label">Nome do estabelecimento</label>
        <input value={form.nome} onChange={campo("nome")} />
      </div>

      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Contato (pessoa)</label>
          <input value={form.contato_nome} onChange={campo("contato_nome")} placeholder="Nome do responsável" />
        </div>
        <div className="form-row">
          <label className="field-label">Cargo</label>
          <input value={form.contato_cargo} onChange={campo("contato_cargo")} />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Telefone</label>
          <input value={form.telefone} onChange={campo("telefone")} />
        </div>
        <div className="form-row">
          <label className="field-label">E-mail</label>
          <input value={form.email} onChange={campo("email")} />
        </div>
      </div>

      {/* CEP + botão dedicado de busca */}
      <div className="form-row">
        <label className="field-label">CEP</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={form.cep} onChange={campo("cep")} placeholder="00000-000" style={{ flex: 1 }} />
          <button className="ghost" onClick={buscarCep} disabled={buscando} style={{ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
            <Search size={14} /> {buscando ? "Buscando..." : "Buscar CEP"}
          </button>
        </div>
      </div>

      {/* Conferência do endereço + mini-mapa */}
      {local && (
        <div className="cad-conferencia">
          <div className="cad-conf-titulo"><MapPin size={14} /> Confira o endereço encontrado</div>
          <div className="cad-conf-endereco">{local.endereco}</div>

          {local.lat != null ? (
            <>
              <div className="cad-mini-mapa">
                <MapContainer center={[local.lat, local.lng]} zoom={local.preciso ? 16 : 13} scrollWheelZoom={false} dragging={true} key={`${local.lat}-${local.lng}`}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[local.lat, local.lng]} icon={criarPinIcon(COR_ETAPA[form.etapa])} />
                </MapContainer>
              </div>
              {!local.preciso && (
                <div className="feedback-card warning" style={{ marginTop: 10 }}>
                  <div className="feedback-text">
                    Não achamos a rua exata — o mapa está no centro de {local.cidade}. O cadastro é possível, mas a posição pode não ser precisa.
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="feedback-card danger"><div className="feedback-text">Endereço encontrado, mas sem localização no mapa.</div></div>
          )}
        </div>
      )}

      <div className="form-grid" style={{ marginTop: 12 }}>
        <div className="form-row">
          <label className="field-label">Valor estimado (R$)</label>
          <input type="number" step="100" value={form.valor} onChange={campo("valor")} />
        </div>
        <div className="form-row">
          <label className="field-label">Segmento</label>
          <select value={form.segmento} onChange={campo("segmento")}>
            {segmentosUnicos.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-row">
          <label className="field-label">Etapa inicial</label>
          <select value={form.etapa} onChange={campo("etapa")}>
            {ETAPAS.map((e) => <option key={e}>{e}</option>)}
          </select>
        </div>
        <div className="form-row">
          <label className="field-label">Responsável</label>
          <select value={form.responsavel_id} onChange={campo("responsavel_id")}>
            {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
          </select>
        </div>
      </div>

      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={cadastrar} disabled={salvando || !local} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Check size={15} /> {salvando ? "Cadastrando..." : "Cadastrar cliente"}
        </button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
      {!local && (
        <p style={{ fontSize: 11, color: "var(--text-4)", marginTop: 8 }}>
          Busque o CEP e confira o endereço no mapa antes de cadastrar.
        </p>
      )}
    </Modal>
  );
}
