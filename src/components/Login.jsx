// Pantalla de inicio de sesión.
import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, sesion } from "../api";
import Recorrido from "./Recorrido";
import { CampoClave } from "./ui";

// A dónde va cada rol después de entrar
const RUTAS = { admin: "/admin-dashboard", vendedor: "/vendedor-dashboard" };

const saludo = () => {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? "Buenos días" : h >= 12 && h < 19 ? "Buenas tardes" : "Buenas noches";
};

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null); // { texto, campos: true si son los datos escritos }
  const [loading, setLoading] = useState(false);
  const clave = useRef(null);

  // Con la sesión abierta no se vuelve a pedir la clave
  const destino = RUTAS[sesion()];
  if (destino) return <Navigate to={destino} replace />;

  const entrar = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api("/login", { username: username.trim(), password });
      if (!RUTAS[data.rol]) {
        return setError({ texto: "Tu usuario no tiene un rol asignado. Avisa a tu administrador." });
      }
      ["username", "rol", "zona", "token"].forEach((k) => localStorage.setItem(k, data[k]));
      navigate(RUTAS[data.rol]);
    } catch (err) {
      const campos = [400, 401, 403, 404].includes(err.status);
      setError({ texto: err.message, campos });
      if (campos) clave.current.focus();
    } finally {
      setLoading(false);
    }
  };

  const invalido = error?.campos ? { "aria-invalid": true, "aria-describedby": "error" } : {};

  return (
    <main className="pantalla acceso">
      <div className="marca">
        <div className="logo">
          <svg
            viewBox="0 0 24 26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21ZM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />
            <ellipse cx="12" cy="22" rx="9" ry="2.8" opacity=".5" />
          </svg>
          <div>
            <h1>IMPACTOS</h1>
            <p>Registro de visitas comerciales</p>
          </div>
        </div>
        <Recorrido />
      </div>
      <form className="hoja" onSubmit={entrar}>
        <h2>{saludo()}</h2>
        <label htmlFor="usuario">Usuario</label>
        <input
          id="usuario"
          className="campo"
          value={username}
          {...invalido}
          onChange={(e) => {
            setUsername(e.target.value);
            setError(null);
          }}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={window.matchMedia("(pointer: fine)").matches}
          required
        />
        <label htmlFor="clave">Contraseña</label>
        <CampoClave
          id="clave"
          ref={clave}
          value={password}
          {...invalido}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
          autoComplete="current-password"
          required
        />
        {error && (
          <p id="error" className="aviso mal" role="alert">
            {error.texto}
          </p>
        )}
        <button className="btn" disabled={loading}>
          {loading && <span className="giro" aria-hidden="true" />}
          {loading ? "Entrando..." : "Iniciar sesión"}
        </button>
        <p className="ayuda">¿No puedes entrar? Habla con tu administrador.</p>
        <footer className="credito">
          <Link to="/terminos">Términos y condiciones</Link>
          <br />
          Creado por Kevin García · <a href="mailto:kevingarcia4171@gmail.com">kevingarcia4171@gmail.com</a>
        </footer>
      </form>
    </main>
  );
};

export default Login;
