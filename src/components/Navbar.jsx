import { NavLink } from "react-router-dom";
import "./Navbar.css";

const tabs = [
  { path: "/nuevo", label: "✨ Nuevo Pedido" },
  { path: "/pedidos", label: "📋 Pedidos" },
  { path: "/contabilidad", label: "💰 Contabilidad" },
];

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="logo-emoji">🍬</span>
        <div>
          <div className="logo-name">Myriam Golosinas</div>
          <div className="logo-subtitle">Gestión de pedidos</div>
        </div>
      </div>
      <nav className="navbar-links">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export default Navbar;
