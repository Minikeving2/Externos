import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Icono } from "./ui";

const RUTAS = { admin: "/admin-dashboard", vendedor: "/vendedor-dashboard" };

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api("/login", { username, password });
      ["username", "rol", "zona", "token"].forEach((k) => localStorage.setItem(k, data[k]));
      if (RUTAS[data.rol]) navigate(RUTAS[data.rol]);
      else setError("Tu usuario no tiene un rol válido.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pantalla acceso">
      <div className="marca">
        <Icono n="pin" s={40} />
        <h1>IMPACTOS</h1>
        <p>Registro de visitas comerciales</p>
      </div>
      <form className="hoja" onSubmit={entrar}>
        <label htmlFor="usuario">Usuario</label>
        <input id="usuario" className="campo" value={username} onChange={(e) => setUsername(e.target.value)}
          autoComplete="username" autoCapitalize="none" required />
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" className="campo" type="password" value={password}
          onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        {error && <p className="aviso mal" role="alert">{error}</p>}
        <button className="btn" disabled={loading}>{loading ? "Entrando..." : "Iniciar sesión"}</button>
      </form>
    </div>
  );
};

export default Login;
