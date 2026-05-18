import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  deletePedido,
  fetchPedidos,
  updatePedido,
} from "../services/pedidoService.js";
import "../styles/Pedidos.css";

const formatPeso = (num) => {
  const n = Number(num || 0);
  const [int, dec] = n.toFixed(2).split(".");
  const intFormatted = parseInt(int).toLocaleString("es-AR");
  return `$${intFormatted},${dec}`;
};

const estadoLabel = {
  pendiente: "⏳ Pendiente",
  preparacion: "🔧 En preparación",
  listo: "✅ Listo",
  completado: "💚 Completado",
  cancelado: "❌ Cancelado",
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

function Pedidos() {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [fecha, setFecha] = useState("");
  const [message, setMessage] = useState("");

  const loadPedidos = async () => {
    setLoading(true);
    try {
      const data = await fetchPedidos({ search, estado, fecha });
      setPedidos(data);
    } catch (error) {
      setMessage("Error al cargar pedidos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPedidos();
  }, [search, estado, fecha]);

  const updateStatus = async (pedido, newEstado) => {
    try {
      await updatePedido(pedido._id, { ...pedido, estado: newEstado });
      setMessage(`Pedido ${pedido.cliente} actualizado a ${newEstado}.`);
      loadPedidos();
    } catch (error) {
      setMessage("No se pudo actualizar el estado.");
    }
  };

  const completePedido = async (pedido) => updateStatus(pedido, "completado");

  const cancelPedido = async (pedido) => {
    if (!window.confirm("¿Cancelar este pedido?")) return;
    await updateStatus(pedido, "cancelado");
  };

  const removePedido = async (pedido) => {
    if (!window.confirm("¿Eliminar este pedido definitivamente?")) return;
    try {
      await deletePedido(pedido._id);
      setMessage("Pedido eliminado correctamente.");
      loadPedidos();
    } catch (error) {
      setMessage("No se pudo eliminar el pedido.");
    }
  };

  return (
    <section className="page-card">
      <div className="page-header">
        <div>
          <h1>Pedidos</h1>
          <p>Filtra, edita y administra los pedidos registrados.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/nuevo")}>
          + Nuevo pedido
        </button>
      </div>

      <div className="filters-row">
        <input
          className="search-box"
          placeholder="Buscar cliente, email o Instagram"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="preparacion">En preparación</option>
          <option value="listo">Listo</option>
          <option value="completado">Completado</option>
          <option value="cancelado">Cancelado</option>
        </select>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </div>

      {message && <div className="list-message">{message}</div>}

      {loading ? (
        <div className="empty">Cargando pedidos...</div>
      ) : pedidos.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🗂️</div>
          <p>No hay pedidos que coincidan con los filtros.</p>
        </div>
      ) : (
        <div className="pedidos-grid">
          {pedidos.map((pedido) => (
            <article
              key={pedido._id}
              className={`pedido-card ${pedido.estado}`}
            >
              <div className="pedido-header">
                <div>
                  <div className="pedido-cliente">{pedido.cliente}</div>
                  <div className="pedido-num">#{pedido._id.slice(-6)}</div>
                  <div className="pedido-meta">
                    <strong>Creado:</strong> {formatDate(pedido.createdAt)} ·{" "}
                    <strong>Entrega:</strong>{" "}
                    {pedido.entrega ? formatDate(pedido.entrega) : "/"}
                  </div>
                  <div className="pedido-meta">
                    {pedido.tel && <span>Celular: {pedido.tel}</span>} ·{" "}
                    {pedido.email && <span>Email: {pedido.email}</span>}
                  </div>
                </div>
                <div className="pedido-status-wrapper">
                  <select
                    value={pedido.estado}
                    onChange={(e) => updateStatus(pedido, e.target.value)}
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="preparacion">En preparación</option>
                    <option value="listo">Listo</option>
                    <option value="completado">Completado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                  <span className={`badge badge-${pedido.estado}`}>
                    {estadoLabel[pedido.estado]}
                  </span>
                </div>
              </div>

              <div className="pedido-info-row">
                {pedido.sena ? (
                  <span>Seña {formatPeso(pedido.sena)}</span>
                ) : null}
              </div>

              <div className="pedido-productos">
                {(pedido.productos || []).map((item, index) => (
                  <span className="prod-chip" key={`${pedido._id}-${index}`}>
                    {item.type} ({item.qty})
                  </span>
                ))}
              </div>

              <div className="pedido-table-wrapper">
                <table className="pedido-items-table">
                  <thead>
                    <tr>
                      <th>Artículo</th>
                      <th>Cantidad</th>
                      <th>Precio unit.</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(pedido.productos || []).map((item, index) => {
                      const subtotal =
                        (Number(item.qty) || 0) * (Number(item.price) || 0);
                      return (
                        <tr key={`${pedido._id}-row-${index}`}>
                          <td data-label="Artículo">
                            {item.type}
                            {item.desc ? `: ${item.desc}` : ""}
                          </td>
                          <td data-label="Cantidad">{item.qty || 0}</td>
                          <td data-label="Precio unit.">
                            {formatPeso(item.price || 0)}
                          </td>
                          <td data-label="Subtotal">{formatPeso(subtotal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pedido-summary">
                <div className="pedido-summary-row">
                  <span>Total</span>
                  <strong>{formatPeso(pedido.total || 0)}</strong>
                </div>
                <div className="pedido-summary-row">
                  <span>Seña</span>
                  <strong className="summary-note">
                    -{formatPeso(pedido.sena || 0)}
                  </strong>
                </div>
                <div className="pedido-summary-row grand">
                  <span>A pagar</span>
                  <strong>
                    {formatPeso(
                      Math.max((pedido.total || 0) - (pedido.sena || 0), 0),
                    )}
                  </strong>
                </div>
              </div>

              <div className="pedido-actions">
                <button
                  className="action-btn"
                  onClick={() => navigate(`/nuevo/${pedido._id}`)}
                >
                  ✏️ Editar
                </button>
                {pedido.estado !== "completado" &&
                  pedido.estado !== "cancelado" && (
                    <button
                      className="action-btn complete-btn"
                      onClick={() => completePedido(pedido)}
                    >
                      ✅ Completar
                    </button>
                  )}
                {pedido.estado !== "cancelado" && (
                  <button
                    className="action-btn"
                    onClick={() => cancelPedido(pedido)}
                  >
                    ❌ Cancelar
                  </button>
                )}
                <button
                  className="action-btn"
                  onClick={() => removePedido(pedido)}
                >
                  🗑 Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Pedidos;
