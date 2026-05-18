import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import NuevoPedido from "./pages/NuevoPedido.jsx";
import Pedidos from "./pages/Pedidos.jsx";
import Contabilidad from "./pages/Contabilidad.jsx";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Navigate to="/nuevo" replace />} />
            <Route path="/nuevo" element={<NuevoPedido />} />
            <Route path="/nuevo/:id" element={<NuevoPedido />} />
            <Route path="/pedidos" element={<Pedidos />} />
            <Route path="/contabilidad" element={<Contabilidad />} />
            <Route path="*" element={<Navigate to="/nuevo" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
