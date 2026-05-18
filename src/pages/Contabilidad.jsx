import { useEffect, useMemo, useState } from "react";
import { fetchPedidos } from "../services/pedidoService.js";
import "../styles/Contabilidad.css";

const PERIODS = [
  { key: "dia", label: "Día" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mes" },
];

const icons = {
  Golosinas: "🍬",
  Globos: "🎈",
  Vasos: "🥤",
  Velas: "🕯️",
  Bengalas: "✨",
  Souvenirs: "🎁",
  Cajitas: "📦",
  Bolsitas: "🛍️",
  Adornos: "🎀",
  Otro: "⭐",
};

const formatKey = (date, period) => {
  if (period === "mes") {
    return date.toLocaleDateString("es-AR", {
      month: "short",
      year: "numeric",
    });
  }
  if (period === "semana") {
    const oneJan = new Date(date.getFullYear(), 0, 1);
    const week = Math.ceil(
      ((date - oneJan) / 86400000 + oneJan.getDay() + 1) / 7,
    );
    return `S${week} ${date.getFullYear()}`;
  }
  return date.toLocaleDateString("es-AR", { day: "2-digit", month: "short" });
};

function Contabilidad() {
  const [pedidos, setPedidos] = useState([]);
  const [period, setPeriod] = useState("dia");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchPedidos()
      .then(setPedidos)
      .catch(() =>
        setMessage("No se pudieron cargar los datos de contabilidad."),
      );
  }, []);

  const completed = pedidos.filter((pedido) => pedido.estado === "completado");
  const pendientes = pedidos.filter(
    (pedido) => !["completado", "cancelado"].includes(pedido.estado),
  );

  const stats = useMemo(() => {
    const ingresos = completed.reduce(
      (sum, pedido) => sum + Number(pedido.total || 0),
      0,
    );
    const costo = completed.reduce(
      (sum, pedido) => sum + Number(pedido.totalCosto || 0),
      0,
    );
    const ganancia = completed.reduce(
      (sum, pedido) => sum + Number(pedido.ganancia || 0),
      0,
    );
    const senas = pedidos.reduce(
      (sum, pedido) => sum + Number(pedido.sena || 0),
      0,
    );
    return { ingresos, costo, ganancia, senas };
  }, [completed, pedidos]);

  const chartData = useMemo(() => {
    const grouped = {};
    completed.forEach((pedido) => {
      if (!pedido.completadoEn) return;
      const date = new Date(pedido.completadoEn);
      const key = formatKey(date, period);
      grouped[key] = grouped[key] || { ingresos: 0, ganancia: 0 };
      grouped[key].ingresos += Number(pedido.total || 0);
      grouped[key].ganancia += Number(pedido.ganancia || 0);
    });
    return Object.entries(grouped).slice(-10);
  }, [completed, period]);

  const topProducts = useMemo(() => {
    const counts = {};
    completed.forEach((pedido) => {
      (pedido.productos || []).forEach((item) => {
        counts[item.type] = (counts[item.type] || 0) + Number(item.qty || 0);
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [completed]);

  const maxIncome = Math.max(...chartData.map(([_, data]) => data.ingresos), 1);

  return (
    <section className="page-card">
      <div className="page-header">
        <div>
          <h1>Contabilidad</h1>
          <p>Resumen financiero de pedidos completados y métricas clave.</p>
        </div>
      </div>

      {message && <div className="list-message">{message}</div>}

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-label">Pedidos completados</div>
          <div className="stat-value pink">{completed.length}</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-label">Ingresos</div>
          <div className="stat-value green">${stats.ingresos.toFixed(0)}</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon">📉</div>
          <div className="stat-label">Costo</div>
          <div className="stat-value yellow">${stats.costo.toFixed(0)}</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-label">Ganancia</div>
          <div className="stat-value cyan">${stats.ganancia.toFixed(0)}</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-label">Pendientes</div>
          <div className="stat-value">{pendientes.length}</div>
        </article>
        <article className="stat-card">
          <div className="stat-icon">💵</div>
          <div className="stat-label">Señas</div>
          <div className="stat-value">${stats.senas.toFixed(0)}</div>
        </article>
      </div>

      <div className="period-tabs">
        {PERIODS.map((option) => (
          <button
            key={option.key}
            className={`period-btn ${period === option.key ? "active" : ""}`}
            onClick={() => setPeriod(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="income-section">
        <div className="income-table-card">
          <h2>Ingresos recientes</h2>
          <table className="income-table">
            <thead>
              <tr>
                <th>Período</th>
                <th>Ingresos</th>
                <th>Ganancia</th>
              </tr>
            </thead>
            <tbody>
              {chartData.length === 0 ? (
                <tr>
                  <td colSpan="3">Sin datos</td>
                </tr>
              ) : (
                chartData.map(([key, data]) => (
                  <tr key={key}>
                    <td>{key}</td>
                    <td>${data.ingresos.toFixed(0)}</td>
                    <td>${data.ganancia.toFixed(0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bar-chart-card">
          <h2>Flujo de ingresos</h2>
          <div className="bar-chart">
            {chartData.map(([key, data]) => (
              <div className="bar-col" key={key}>
                <div
                  className="bar"
                  style={{ height: `${(data.ingresos / maxIncome) * 100}%` }}
                ></div>
                <div className="bar-label">{key}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="top-productos-card">
        <h2>Top productos</h2>
        {topProducts.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🍭</div>
            <p>Sin datos</p>
          </div>
        ) : (
          <ul className="top-list">
            {topProducts.map(([type, amount]) => (
              <li key={type}>
                <span>{icons[type] || "⭐"}</span>
                <strong>{type}</strong>
                <span>{amount} uds</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default Contabilidad;
