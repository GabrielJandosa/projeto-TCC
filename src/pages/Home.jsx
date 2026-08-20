import { useNavigate } from "react-router-dom";
import { Map, KanbanSquare, CalendarDays, BarChart3, Users } from "lucide-react";

const MODULOS = [
  { icon: Map, titulo: "Mapa", desc: "Visualização geoespacial dos clientes da carteira.", rota: "/mapa" },
  { icon: KanbanSquare, titulo: "Kanban", desc: "Funil de vendas com etapas e checklist de qualificação.", rota: "/kanban" },
  { icon: CalendarDays, titulo: "Agenda", desc: "Calendário operacional com atividades e sugestões.", rota: "/agenda" },
  { icon: BarChart3, titulo: "Dashboard", desc: "Indicadores táticos de carteira, atividades e conversão.", rota: "/dashboard" },
  { icon: Users, titulo: "Clientes", desc: "Base completa de clientes cadastrados na plataforma.", rota: "/clientes" },
];

export default function Home() {
  const navigate = useNavigate();
  const hoje = new Date().toLocaleDateString("pt-BR");

  return (
    <div style={{ textAlign: "center", paddingTop: 30 }}>
      <span
        style={{
          display: "inline-block", padding: "6px 14px", borderRadius: 999,
          background: "var(--accent-sub)", border: "1px solid var(--accent-glow)",
          color: "#93B3FF", fontSize: 11, fontWeight: 700, letterSpacing: 1.2,
          textTransform: "uppercase", marginBottom: 20,
        }}
      >
        ● Plataforma Operacional
      </span>

      <h1
        style={{
          fontSize: 56, fontWeight: 900, lineHeight: 1, letterSpacing: -2.5,
          background: "linear-gradient(135deg, #F8FAFC 0%, #94A3B8 60%, #4F7DFF 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          margin: "0 0 14px 0",
        }}
      >
        Horizon CRM
      </h1>

      <p style={{ color: "var(--text-2)", maxWidth: 620, margin: "0 auto", lineHeight: 1.6, fontSize: 15 }}>
        CRM para controle do seu território. Domine seus clientes, organize seu funil e expanda seus horizontes!
      </p>
      <p className="mono" style={{ color: "var(--text-4)", fontSize: 12, marginTop: 18 }}>
        v1.0 • {hoje}
      </p>

      <div className="section-title" style={{ margin: "44px 0 20px 0" }}>Módulos</div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, textAlign: "left" }}>
        {MODULOS.map(({ icon: Icon, titulo, desc, rota }) => (
          <div
            key={rota}
            onClick={() => navigate(rota)}
            className="section-card"
            style={{ cursor: "pointer", marginBottom: 0, minHeight: 170, display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <div>
              <div
                style={{
                  width: 42, height: 42, borderRadius: "var(--r-sm)",
                  background: "var(--accent-sub)", border: "1px solid var(--accent-glow)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: 14, color: "var(--accent)",
                }}
              >
                <Icon size={20} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{titulo}</div>
              <div style={{ fontSize: 12, color: "var(--text-3)", lineHeight: 1.5 }}>{desc}</div>
            </div>
            <div style={{ marginTop: 14, color: "var(--accent)", fontSize: 18 }}>→</div>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 80, paddingTop: 24, borderTop: "1px solid var(--border)",
          color: "var(--text-4)", fontSize: 11, letterSpacing: 0.5,
        }}
      >
        HorizonCRM © 2026 • Controle seu horizonte, domine seus clientes e expanda seu território!
      </div>
    </div>
  );
}
