import { ETAPAS } from "../services/clienteService";

// Barra de filtros compartilhada entre Mapa e Kanban.
// Recebe os valores e setters via props (estado fica na página).
export default function FiltrosClientes({
  segmentos, oportunidades, usuarios,
  filtroSegmento, setFiltroSegmento,
  filtroOportunidade, setFiltroOportunidade,
  filtroEtapa, setFiltroEtapa,
  filtroResponsavel, setFiltroResponsavel,
  mostrarEtapa = true,
}) {
  return (
    <div className="filtros-bar">
      <div className="filtro-item">
        <label className="field-label">Segmento</label>
        <select value={filtroSegmento} onChange={(e) => setFiltroSegmento(e.target.value)}>
          <option>Todos</option>
          {segmentos.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="filtro-item">
        <label className="field-label">Oportunidade</label>
        <select value={filtroOportunidade} onChange={(e) => setFiltroOportunidade(e.target.value)}>
          <option>Todos</option>
          {oportunidades.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>

      {mostrarEtapa && (
        <div className="filtro-item">
          <label className="field-label">Etapa</label>
          <select value={filtroEtapa} onChange={(e) => setFiltroEtapa(e.target.value)}>
            <option>Todos</option>
            {ETAPAS.map((e) => <option key={e}>{e}</option>)}
          </select>
        </div>
      )}

      <div className="filtro-item">
        <label className="field-label">Responsável</label>
        <select value={filtroResponsavel} onChange={(e) => setFiltroResponsavel(e.target.value)}>
          <option value="Todos">Todos</option>
          {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>
      </div>
    </div>
  );
}
