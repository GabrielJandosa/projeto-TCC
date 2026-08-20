import { useState } from "react";
import { Check } from "lucide-react";
import Modal from "./Modal";
import { TIPOS_ZONA } from "../services/zonaService";

const SEGMENTOS_PADRAO = ["Alimentação", "Saúde", "Varejo", "Serviços", "Educação"];

// Aberto depois que o usuário fecha um polígono no mapa (ver ZonasDesenho).
// coordenadas já vêm prontas de onZonaDesenhada; aqui só coletamos nome/tipo/segmento.
export default function ModalNomearZona({ coordenadas, segmentosDisponiveis, onSalvar, onClose }) {
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState(TIPOS_ZONA.TERRITORIAL);
  const [segmento, setSegmento] = useState((segmentosDisponiveis ?? SEGMENTOS_PADRAO)[0]);
  const [erro, setErro] = useState("");

  function salvar() {
    if (!nome.trim()) {
      setErro("Dê um nome para a zona (ex: Centro, Zona Norte).");
      return;
    }
    onSalvar({
      nome: nome.trim(),
      tipo,
      segmento_alvo: tipo === TIPOS_ZONA.ATUACAO ? segmento : null,
      coordenadas,
    });
  }

  return (
    <Modal titulo="Nomear zona" onClose={onClose}>
      <div className="form-row">
        <label className="field-label">Nome da zona</label>
        <input
          value={nome}
          onChange={(e) => { setNome(e.target.value); setErro(""); }}
          placeholder="Ex: Centro, Zona Norte, Redentora..."
          autoFocus
        />
      </div>

      <div className="form-row">
        <label className="field-label">Tipo de zona</label>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value={TIPOS_ZONA.TERRITORIAL}>Territorial (bairro / região)</option>
          <option value={TIPOS_ZONA.ATUACAO}>Atuação (por segmento)</option>
        </select>
      </div>

      {tipo === TIPOS_ZONA.ATUACAO && (
        <div className="form-row">
          <label className="field-label">Segmento alvo</label>
          <select value={segmento} onChange={(e) => setSegmento(e.target.value)}>
            {(segmentosDisponiveis ?? SEGMENTOS_PADRAO).map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      )}

      {erro && <div className="feedback-card danger"><div className="feedback-text">{erro}</div></div>}

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={salvar} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Check size={15} /> Salvar zona
        </button>
        <button className="ghost" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}
