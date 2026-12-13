import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import Login from "./components/Login";
import VendedorDashboard from "./components/VendedorDashboard";
import AdminDashboard from "./components/AdminDashboard";
import AdminClientes from "./components/AdminClientes";
import PanelClientes from "./components/PanelClientes";

// Solo para navegar: la seguridad real la ponen las Lambdas con el token
const Solo = ({ rol, children }) =>
  localStorage.getItem("rol") === rol && localStorage.getItem("token") ? children : <Navigate to="/" replace />;

const App = () => (
  <Router>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/vendedor-dashboard" element={<Solo rol="vendedor"><VendedorDashboard /></Solo>} />
      <Route path="/admin-dashboard" element={<Solo rol="admin"><AdminDashboard /></Solo>} />
      <Route path="/admin-clientes" element={<Solo rol="admin"><AdminClientes /></Solo>} />
      <Route path="/panelclientes" element={<Solo rol="vendedor"><PanelClientes /></Solo>} />
    </Routes>
  </Router>
);

export default App;
