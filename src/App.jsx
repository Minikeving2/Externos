import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { sesion } from "./api";
import Login from "./components/Login";
import Terminos from "./components/Terminos";
import VendedorDashboard from "./components/VendedorDashboard";
import AdminDashboard from "./components/AdminDashboard";
import AdminClientes from "./components/AdminClientes";
import PanelClientes from "./components/PanelClientes";
import AdminUsuarios from "./components/AdminUsuarios";

// Solo para navegar: la seguridad real la ponen las Lambdas con el token
const Solo = ({ rol, children }) => (sesion() === rol ? children : <Navigate to="/" replace />);

const App = () => (
  <Router>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/terminos" element={<Terminos />} />
      <Route
        path="/vendedor-dashboard"
        element={
          <Solo rol="vendedor">
            <VendedorDashboard />
          </Solo>
        }
      />
      <Route
        path="/admin-dashboard"
        element={
          <Solo rol="admin">
            <AdminDashboard />
          </Solo>
        }
      />
      <Route
        path="/admin-clientes"
        element={
          <Solo rol="admin">
            <AdminClientes />
          </Solo>
        }
      />
      <Route
        path="/admin-usuarios"
        element={
          <Solo rol="admin">
            <AdminUsuarios />
          </Solo>
        }
      />
      <Route
        path="/panelclientes"
        element={
          <Solo rol="vendedor">
            <PanelClientes />
          </Solo>
        }
      />
    </Routes>
  </Router>
);

export default App;
