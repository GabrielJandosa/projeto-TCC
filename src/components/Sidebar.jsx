import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Map, KanbanSquare, CalendarDays, BarChart3, Users, Home, Package, PanelLeftClose, PanelLeft } from "lucide-react";

const LINKS = [
  { to: "/", label: "Início", icon: Home },
  { to: "/mapa", label: "Mapa", icon: Map },
  { to: "/kanban", label: "Kanban", icon: KanbanSquare },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/produtos", label: "Produtos", icon: Package },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/clientes", label: "Clientes", icon: Users },
];

export default function Sidebar() {
  const [recolhida, setRecolhida] = useState(false);

  return (
    <aside className={`sidebar${recolhida ? " recolhida" : ""}`}>
      <button
        className="sidebar-toggle"
        onClick={() => setRecolhida((v) => !v)}
        title={recolhida ? "Expandir menu" : "Recolher menu"}
      >
        {recolhida ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
      </button>

      <div className="sidebar-brand">
        <div className="eyebrow">CRM</div>
        <div className="logo">{recolhida ? "H" : "HORIZON"}</div>
        {!recolhida && (
          <div className="tagline">Controle seu horizonte...<br />Domine seus clientes...<br />Expanda seu território!</div>
        )}
      </div>

      <nav className="sidebar-nav">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            title={recolhida ? label : undefined}
          >
            <Icon size={18} />
            {!recolhida && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
