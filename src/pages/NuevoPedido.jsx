import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createPedido,
  fetchPedidoById,
  updatePedido,
} from "../services/pedidoService.js";
import "../styles/Formulario.css";

const PRODUCT_TYPES = [
  "Golosinas",
  "Globos",
  "Vasos",
  "Velas",
  "Bengalas",
  "Souvenirs",
  "Cajitas",
  "Bolsitas",
  "Adornos",
  "Otro",
];

const formatPeso = (num) => {
  const n = Number(num || 0);
  const [int, dec] = n.toFixed(2).split(".");
  const intFormatted = parseInt(int).toLocaleString("es-AR");
  return `$${intFormatted},${dec}`;
};

const emptyProduct = {
  type: "",
  desc: "",
  qty: 0,
  price: 0,
};

const initialForm = {
  cliente: "",
  tel: "",
  email: "",
  fecha: new Date().toISOString().slice(0, 10),
  entrega: "",
  entregaTipo: "Retira en local",
  direccion: "",
  pago: "Efectivo",
  sena: 0,
  notas: "",
  notasInt: "",
};

const formatSenaDisplay = (value) => {
  if (!value) return "$0,00";
  const numValue = Number(value);
  const [int, dec] = numValue.toFixed(2).split(".");
  const intFormatted = parseInt(int).toLocaleString("es-AR");
  return `$${intFormatted},${dec}`;
};

const formatInputNumberForField = (cleaned) => {
  if (!cleaned) return "";
  const parts = cleaned.split(",");
  const int = parts[0] || "0";
  const dec = parts[1] || "";
  const intFormatted = parseInt(int || 0).toLocaleString("es-AR");
  return dec ? `${intFormatted},${dec}` : `${intFormatted}`;
};

const findCursorPosFromDigitIndex = (formatted, digitIndex) => {
  let digits = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/[0-9]/.test(formatted[i])) {
      digits++;
      if (digits > digitIndex) return i + 1;
    }
  }
  return formatted.length;
};

const parseSenarInput = (input) => {
  // Solo permitir dígitos, coma y punto
  let cleaned = input.replace(/[^\d.,]/g, "");

  // Eliminar separadores de miles (puntos) si existen
  cleaned = cleaned.replace(/\./g, "");

  // Dividir por coma para separar enteros y decimales
  const parts = cleaned.split(",");

  // Si hay más de una coma, solo mantener la primera
  if (parts.length > 2) {
    cleaned = parts[0] + "," + parts[1];
  }

  // Limitar decimales a máximo 2 dígitos
  const [integerPart, decimalPart] = cleaned.split(",");
  if (decimalPart && decimalPart.length > 2) {
    cleaned = integerPart + "," + decimalPart.slice(0, 2);
  }

  return cleaned;
};

function NuevoPedido() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [productos, setProductos] = useState([emptyProduct]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [senaRawInput, setSenaRawInput] = useState("");
  const [priceRaw, setPriceRaw] = useState([""]);

  useEffect(() => {
    if (id) {
      setLoading(true);
      fetchPedidoById(id)
        .then((pedido) => {
          setForm({
            cliente: pedido.cliente || "",
            tel: pedido.tel || "",
            email: pedido.email || "",
            fecha: pedido.fecha || new Date().toISOString().slice(0, 10),
            entrega: pedido.entrega || "",
            entregaTipo: pedido.entregaTipo || "Retira en local",
            direccion: pedido.direccion || "",
            pago: pedido.pago || "Efectivo",
            sena: pedido.sena || 0,
            notas: pedido.notas || "",
            notasInt: pedido.notasInt || "",
          });
          setSenaRawInput(
            pedido.sena
              ? parseSenarInput(String(pedido.sena).replace(".", ","))
              : "",
          );
          const prods = pedido.productos.length
            ? pedido.productos
            : [emptyProduct];
          setProductos(prods);
          setPriceRaw(
            prods.map((p) =>
              p.price ? parseSenarInput(String(p.price).replace(".", ",")) : "",
            ),
          );
        })
        .catch(() => {
          setMessage("No se pudo cargar el pedido.");
        })
        .finally(() => setLoading(false));
    } else {
      resetForm();
    }
  }, [id]);

  const totals = useMemo(() => {
    const totalVenta = productos.reduce(
      (sum, item) => sum + Number(item.qty || 0) * Number(item.price || 0),
      0,
    );
    const totalCosto = 0;
    const ganancia = totalVenta - totalCosto;
    return { totalVenta, totalCosto, total: totalVenta, ganancia };
  }, [productos]);

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleProductChange = (index, field, value) => {
    setProductos((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: field === "qty" ? Number(value) : value,
            }
          : item,
      ),
    );
  };

  const handleProductPriceChange = (index, e) => {
    const rawValue = e.target.value;
    const parsed = parseSenarInput(rawValue);
    // store raw (no thousands) in input
    setPriceRaw((prev) => prev.map((v, i) => (i === index ? parsed : v)));
    const numValue = parsed ? Number(parsed.replace(",", ".")) : 0;
    setProductos((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, price: numValue } : item,
      ),
    );
  };

  const addProduct = () => {
    setProductos((prev) => [...prev, { ...emptyProduct }]);
    setPriceRaw((prev) => [...prev, ""]);
  };

  const removeProduct = (index) => {
    setProductos((prev) => prev.filter((_, idx) => idx !== index));
    setPriceRaw((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetForm = () => {
    setForm(initialForm);
    setSenaRawInput("");
    setProductos([emptyProduct]);
    setPriceRaw([""]);
    setMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.cliente.trim()) {
      setMessage("El nombre del cliente es obligatorio.");
      return;
    }

    const payload = {
      ...form,
      sena: Number(form.sena || 0),
      productos: productos.filter(
        (item) => item.desc.trim() || item.qty || item.price,
      ),
    };

    try {
      setLoading(true);
      if (id) {
        await updatePedido(id, payload);
        setMessage("Pedido actualizado correctamente.");
      } else {
        await createPedido(payload);
        setMessage("Pedido creado correctamente.");
      }
      setTimeout(() => navigate("/pedidos"), 800);
    } catch (error) {
      setMessage("Error al guardar el pedido.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-card">
      <div className="page-header">
        <div>
          <h1>{id ? "Editar Pedido" : "Nuevo Pedido"}</h1>
          <p>Registra nuevos pedidos y administra el detalle de productos.</p>
        </div>
      </div>

      {message && <div className="form-message">{message}</div>}

      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="form-group full">
          <label>Cliente</label>
          <input
            value={form.cliente}
            onChange={(e) => handleFormChange("cliente", e.target.value)}
            placeholder="Nombre del cliente"
          />
        </div>

        <div className="form-group">
          <label>Teléfono</label>
          <input
            value={form.tel}
            onChange={(e) => handleFormChange("tel", e.target.value)}
            placeholder="Teléfono"
          />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => handleFormChange("email", e.target.value)}
            placeholder="Email"
          />
        </div>

        <div className="form-group">
          <label>Fecha de pedido</label>
          <input
            type="date"
            value={form.fecha}
            onChange={(e) => handleFormChange("fecha", e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Fecha de entrega</label>
          <input
            type="date"
            value={form.entrega}
            onChange={(e) => handleFormChange("entrega", e.target.value)}
          />
        </div>

        <div className="form-group full">
          <label>Dirección</label>
          <input
            value={form.direccion}
            onChange={(e) => handleFormChange("direccion", e.target.value)}
            placeholder="Dirección de entrega"
          />
        </div>

        <div className="form-group">
          <label>Forma de pago</label>
          <select
            value={form.pago}
            onChange={(e) => handleFormChange("pago", e.target.value)}
          >
            <option>Efectivo</option>
            <option>Transferencia</option>
            <option>Mercado Pago</option>
            <option>Otro</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="f-sena">Seña</label>
          <div className="sena-input-wrapper">
            <input
              id="f-sena"
              type="text"
              name="sena"
              value={senaRawInput}
              onChange={(e) => {
                const raw = parseSenarInput(e.target.value);
                setSenaRawInput(raw);
                const numValue = raw ? Number(raw.replace(",", ".")) : 0;
                setForm({ ...form, sena: numValue });
              }}
              placeholder="Ej: 2000,50 o 2000.50"
              inputMode="decimal"
            />
            <span className="sena-display">
              {formatSenaDisplay(Number(form.sena || 0))}
            </span>
          </div>
        </div>
        <div className="form-group full">
          <label>Notas</label>
          <textarea
            value={form.notas}
            onChange={(e) => handleFormChange("notas", e.target.value)}
            placeholder="Informacion adicional"
          />
        </div>

        <div className="form-group full product-table-wrapper">
          <div className="products-header">
            <span>Productos</span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={addProduct}
            >
              + Agregar producto
            </button>
          </div>
          <div className="product-table">
            <div className="product-table-head">
              <span>Tipo</span>
              <span>Producto</span>
              <span>Cant.</span>
              <span>Precio</span>
              <span>Subtotal</span>
              <span></span>
            </div>
            {productos.map((item, index) => {
              const subtotal = Number(item.qty || 0) * Number(item.price || 0);
              return (
                <div className="product-row" key={index}>
                  <div className="product-field">
                    <span className="product-field-label">Tipo</span>
                    <select
                      value={item.type}
                      onChange={(e) =>
                        handleProductChange(index, "type", e.target.value)
                      }
                    >
                      <option value="" disabled>
                        Tipo
                      </option>
                      {PRODUCT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="product-field">
                    <span className="product-field-label">Producto</span>
                    <input
                      value={item.desc}
                      onChange={(e) =>
                        handleProductChange(index, "desc", e.target.value)
                      }
                      placeholder="Descripción"
                    />
                  </div>
                  <div className="product-field">
                    <span className="product-field-label">Cant.</span>
                    <input
                      value={item.qty}
                      onChange={(e) =>
                        handleProductChange(index, "qty", e.target.value)
                      }
                      placeholder="Cantidad"
                    />
                  </div>
                  <div className="product-field price-cell">
                    <span className="product-field-label">Precio</span>
                    <div className="price-cell-inner">
                      <input
                        value={priceRaw[index] ?? String(item.price || "")}
                        onChange={(e) => handleProductPriceChange(index, e)}
                        placeholder="Precio"
                        inputMode="decimal"
                      />
                      <span className="price-display">
                        {priceRaw[index]
                          ? formatPeso(
                              Number(priceRaw[index].replace(",", ".")),
                            )
                          : formatPeso(item.price)}
                      </span>
                    </div>
                  </div>
                  <div className="product-field">
                    <span className="product-field-label">Subtotal</span>
                    <div className="product-subtotal">
                      {formatPeso(subtotal)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-remove"
                    onClick={() => removeProduct(index)}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="form-group full totals-box">
          <div className="total-item">
            <span className="tl">Subtotal</span>
            <span className="tv">{formatPeso(totals.totalVenta)}</span>
          </div>
          <div className="total-item">
            <span className="tl">Costo total</span>
            <span className="tv">{formatPeso(totals.totalCosto)}</span>
          </div>
          <div className="total-item grand">
            <span className="tl">Total</span>
            <span className="tv">{formatPeso(totals.total)}</span>
          </div>
          <div className="total-item">
            <span className="tl">Ganancia</span>
            <span
              className="tv"
              style={{
                color:
                  totals.ganancia >= 0
                    ? "var(--candy-green)"
                    : "var(--candy-pink)",
              }}
            >
              {formatPeso(totals.ganancia)}
            </span>
          </div>
        </div>

        <div className="actions-row full">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? "Guardando..."
              : id
                ? "Actualizar pedido"
                : "Guardar pedido"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/pedidos")}
          >
            Volver a pedidos
          </button>
        </div>
      </form>
    </section>
  );
}

export default NuevoPedido;
