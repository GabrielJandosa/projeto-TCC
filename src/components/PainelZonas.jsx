import { Trash2, Sparkles } from "lucide-react";
import { COR_ETAPA, ETAPAS } from "../services/clienteService";
import { metricasZona } from "../services/zonaService";

// Lista as zonas cadastradas com métricas (total, distribuição por etapa, conversão).
// Segue o mesmo padrão visual dos outros painéis do projeto (.section-card).
export default function PainelZonas({ zonas, clientes, onExcluir, onFocar, onSugerirAtuacao, segmentosDisponiveis }) {
  return (
    <div className="section-card">
      <div className="section-title">Zonas geográficas ({zonas.length})</div>

      <button
        className="ghost"
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 14 }}
        onClick={onSugerirAtuacao}
      >
        <Sparkles size={14} /> Sugerir zona de atuação por segmento
      </button>

      {zonas.length === 0 ? (
        <div className="empty-state">
          Nenhuma zona criada ainda. Use o ícone de polígono no mapa para desenhar uma (ex: Centro, Zona Norte) e nomeá-la.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {zonas.map((zona) => {
            const m = metricasZona(clientes, zona);
            return (
              <div
                key={zona.id}
                onClick={() => onFocar?.(zona)}
                style={{
                  background: "var(--surface-2)", border: "1px solid var(--border)",
                  borderRadius: "var(--r-sm)", padding: "10px 12px", cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: zona.cor, flexShrink: 0 }} />
                  <strong style={{ fontSize: 13, flex: 1 }}>{zona.nome}</strong>
                  <span style={{
                    fontSize: 9.5, padding: "2px 7px", borderRadius: 20, fontWeight: 700,
                    textTransform: "uppercase", letterSpacing: 0.3,
                    background: zona.tipo === "atuacao" ? "var(--success-sub)" : "var(--accent-sub)",
                    color: zona.tipo === "atuacao" ? "var(--success)" : "var(--accent)",
                  }}>
                    {zona.tipo === "atuacao" ? zona.segmento_alvo : "território"}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 14, fontSize: 11.5, color: "var(--text-3)", marginBottom: 8 }}>
                  <span><b style={{ color: "var(--text-1)" }}>{m.total}</b> clientes</span>
                  <span>conversão <b style={{ color: "var(--text-1)" }}>{m.taxaConversao}%</b></span>
                </div>

                {/* barra de composição por etapa */}
                <div style={{ display: "flex", height: 5, borderRadius: 3, overflow: "hidden", background: "var(--surface-3)" }}>
                  {ETAPAS.map((etapa) => {
                    const pct = m.total ? (m.porEtapa[etapa] / m.total) * 100 : 0;
                    return pct > 0 ? (
                      <div key={etapa} style={{ width: `${pct}%`, background: COR_ETAPA[etapa] }} title={`${etapa}: ${m.porEtapa[etapa]}`} />
                    ) : null;
                  })}
                </div>

                <button
                  className="rota-remover"
                  style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 5, fontSize: 11 }}
                  onClick={(e) => { e.stopPropagation(); onExcluir(zona.id); }}
                >
                  <Trash2 size={12} /> Excluir zona
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
