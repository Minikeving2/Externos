// Piezas visuales que comparten las pantallas.
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { cerrarSesion } from "../api";

const TRAZOS = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4",
  pin: "M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21ZM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  edit: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
  users:
    "M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.5M18 14.5a6.500 6.500 0 0 1 3.500 5.500",
  out: "M9 4H5v16h4M15 8l4 4-4 4M19 12H9",
  back: "m14 6-6 6 6 6",
  next: "m9 6 6 6-6 6",
  check: "m5 12.5 4.5 4.5L19 7.5",
  money: "M3 6h18v12H3zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z",
  bag: "M5 8h14l-1 12H6L5 8ZM9 8V6a3 3 0 0 1 6 0v2",
  plus: "M10 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM3.5 20a6.5 6.5 0 0 1 13 0M19 7v6M16 10h6",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1",
  down: "M12 4v11M7 11l5 5 5-5M5 20h14",
  llave: "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM11 12l9-9M17 6l3 3M14 9l2 2",
  ojo: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  ojoNo:
    "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM4 4l16 16",
};

export const Icono = ({ n, s = 20 }) => (
  <svg
    width={s}
    height={s}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={TRAZOS[n]} />
  </svg>
);

export const Encabezado = ({ titulo, sub, children }) => {
  const navigate = useNavigate();
  return (
    <header className="cabecera">
      <div className="barra">
        <div>
          <h1>{titulo}</h1>
          <p>{sub}</p>
        </div>
        <button
          type="button"
          className="redondo"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={() => {
            cerrarSesion();
            navigate("/");
          }}
        >
          <Icono n="out" />
        </button>
      </div>
      {children}
    </header>
  );
};

export const Pestanas = () => (
  <nav className="pestanas">
    <NavLink to="/vendedor-dashboard">
      <i>
        <Icono n="edit" />
      </i>
      Visitar
    </NavLink>
    <NavLink to="/panelclientes">
      <i>
        <Icono n="users" />
      </i>
      Mis clientes
    </NavLink>
  </nav>
);

export const PestanasAdmin = () => (
  <nav className="pestanas">
    <NavLink to="/admin-dashboard">
      <i>
        <Icono n="list" />
      </i>
      Reporte
    </NavLink>
    <NavLink to="/admin-clientes">
      <i>
        <Icono n="users" />
      </i>
      Clientes
    </NavLink>
    <NavLink to="/admin-usuarios">
      <i>
        <Icono n="llave" />
      </i>
      Usuarios
    </NavLink>
  </nav>
);

// Contraseña con botón para verla; el resto de propiedades van al input
export const CampoClave = (props) => {
  const [ver, setVer] = useState(false);
  return (
    <div className="campo clave">
      <input {...props} type={ver ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button type="button" aria-label="Mostrar contraseña" aria-pressed={ver} onClick={() => setVer(!ver)}>
        <Icono n={ver ? "ojoNo" : "ojo"} />
      </button>
    </div>
  );
};

// Estado vacío: dice qué hacer en vez de dejar la pantalla en blanco
export const Vacio = ({ icono, titulo, children }) => (
  <div className="vacio">
    <i>
      <Icono n={icono} s={28} />
    </i>
    <b>{titulo}</b>
    {children && <p>{children}</p>}
  </div>
);

export const Esqueleto = () => (
  <div className="esqueleto" role="status" aria-label="Cargando">
    <span />
    <span />
    <span />
    <span />
  </div>
);

// Mensaje de éxito o de error; role="alert" hace que los lectores de pantalla lo anuncien
export const Aviso = ({ mal, children }) => (
  <p className={`aviso ${mal ? "mal" : "bien"}`} role="alert">
    {children}
  </p>
);
