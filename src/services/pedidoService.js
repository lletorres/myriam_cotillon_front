import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5100/api",
});

export const fetchPedidos = async (params = {}) => {
  const response = await api.get("/pedidos", { params });
  return response.data;
};

export const fetchPedidoById = async (id) => {
  const response = await api.get(`/pedidos/${id}`);
  return response.data;
};

export const createPedido = async (payload) => {
  const response = await api.post("/pedidos", payload);
  return response.data;
};

export const updatePedido = async (id, payload) => {
  const response = await api.put(`/pedidos/${id}`, payload);
  return response.data;
};

export const deletePedido = async (id) => {
  const response = await api.delete(`/pedidos/${id}`);
  return response.data;
};
