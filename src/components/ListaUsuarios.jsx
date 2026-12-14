// Lista de usuarios, ordenada por nombre.
import { iniciales } from "../formato";
import { Esqueleto, Icono } from "./ui";
import { ROLES } from "./roles";

const nombreDe = (u) => u.nombre || u.user;

const ListaUsuarios = ({ usuarios, error, onCrear, onElegir }) => (
  <main className="hoja">
    {error && (
      <p className="aviso mal" role="alert">
        {error}
      </p>
    )}
    {!usuarios && !error && <Esqueleto />}
    {usuarios && (
      <div className="resumen">
        <p className="cuenta">{usuarios.length === 1 ? "1 usuario" : `${usuarios.length} usuarios`}</p>
        <button type="button" className="enlace" onClick={onCrear}>
          <Icono n="plus" /> Crear usuario
        </button>
      </div>
    )}
    <div className="tarjetas">
      {usuarios
        ?.slice()
        .sort((a, b) => nombreDe(a).localeCompare(nombreDe(b)))
        .map((u) => (
          <button type="button" className="item" key={u.user} onClick={() => onElegir(u.user)}>
            <b className="ini">{iniciales(nombreDe(u))}</b>
            <span className="tx">
              {nombreDe(u)}
              <small>
                Usuario {u.user} · {ROLES[u.rol] || u.rol}
              </small>
            </span>
            {/* Un vendedor sin zona no ve ningún cliente: conviene que se note */}
            {u.rol === "vendedor" && !u.zona ? <span className="marcador">Sin zona</span> : <Icono n="next" />}
          </button>
        ))}
    </div>
  </main>
);

export default ListaUsuarios;
