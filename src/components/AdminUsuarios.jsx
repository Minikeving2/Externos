import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { CampoClave, Encabezado, Esqueleto, Icono, PestanasAdmin, iniciales } from "./ui";

const ROLES = { vendedor: "Vendedor", admin: "Administrador" };
const VACIO = { user: "", password: "", nombre: "", rol: "vendedor" };

const AdminUsuarios = () => {
  const [usuarios, setUsuarios] = useState(null); // null = cargando
  const [datos, setDatos] = useState(VACIO);
  const [clientes, setClientes] = useState(null); // para avisar cuántos quedan libres
  const [errorCarga, setErrorCarga] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const confirmacion = useRef(null);
  const yo = localStorage.getItem("username");

  // La vista abierta vive en la URL, así "atrás" vuelve a la lista
  const creando = params.has("nuevo");
  const elegido = usuarios?.find((u) => u.user === params.get("usuario"));

  const cargar = () =>
    api("/listarUsuarios", {})
      .then((d) => { setUsuarios(d.usuarios); setErrorCarga(""); })
      .catch((err) => setErrorCarga(err.message));

  useEffect(() => {
    cargar();
    api("/buscar", { name: "" }).then((d) => setClientes(d.clientes || [])).catch(() => {});
  }, []);

  const abrir = (vista) => { setDatos(VACIO); setAviso(null); setParams(vista); };
  const cerrar = () => navigate(-1);

  const enviar = async (ruta, cuerpo, despues) => {
    setEnviando(true);
    setAviso(null);
    try {
      const res = await api(ruta, cuerpo);
      await despues(res);
    } catch (err) {
      setAviso({ mal: true, texto: err.message });
    } finally {
      setEnviando(false);
    }
  };

  const crear = (e) => {
    e.preventDefault();
    enviar("/saveUsuario", { ...datos, user: datos.user.trim() }, async () => {
      await cargar();
      cerrar();
      setAviso({ texto: `Usuario ${datos.user.trim()} creado.` });
    });
  };

  const cambiarClave = (e) => {
    e.preventDefault();
    enviar("/cambiarClave", { user: elegido.user, password: datos.password }, () => {
      setDatos(VACIO);
      setAviso({ texto: `Contraseña de ${elegido.user} cambiada.` });
    });
  };

  const eliminar = () => {
    confirmacion.current.close();
    const { user, zona } = elegido;
    enviar("/eliminarUsuario", { user }, async ({ liberados }) => {
      setClientes((todos) => todos?.map((c) => (liberados && normal(c.zona) === normal(zona) ? { ...c, zona: "" } : c)));
      await cargar();
      cerrar();
      setAviso({ texto: `Usuario ${user} eliminado.${liberados ? ` Clientes sin asignar: ${liberados}.` : ""}` });
    });
  };

  // Misma normalización que el servidor, para que el aviso cuente bien
  const normal = (zona) => (zona || "").trim().toUpperCase();
  const suyos = elegido?.zona && clientes?.filter((c) => normal(c.zona) === normal(elegido.zona)).length;
  const campo = (nombre) => ({ value: datos[nombre], onChange: (e) => { setDatos({ ...datos, [nombre]: e.target.value }); setAviso(null); } });

  return (
    <div className="pantalla ancha">
      <Encabezado titulo={creando ? "Nuevo usuario" : elegido ? "Usuario" : "Usuarios"} sub="Administración" />
      {creando ? (
        <main className="hoja" key="nuevo">
          <form className="edicion" onSubmit={crear}>
            <label htmlFor="user">Usuario para entrar</label>
            <input id="user" className="campo" required autoComplete="off" autoCapitalize="none" autoCorrect="off"
              spellCheck={false} pattern="\S+" title="Sin espacios" {...campo("user")} />
            <label htmlFor="clave">Contraseña (mínimo 8 caracteres)</label>
            <CampoClave id="clave" autoComplete="new-password" minLength={8} required {...campo("password")} />
            <label htmlFor="nombre">Nombre</label>
            <input id="nombre" className="campo" required autoComplete="off" {...campo("nombre")} />
            <label htmlFor="rol">Rol</label>
            <select id="rol" className="campo" {...campo("rol")}>
              {Object.entries(ROLES).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
            <button className="btn" disabled={enviando}>{enviando ? "Creando..." : "Crear usuario"}</button>
            <button type="button" className="secundario" disabled={enviando} onClick={() => { cerrar(); setAviso(null); }}>Cancelar</button>
          </form>
        </main>
      ) : elegido ? (
        <main className="hoja" key="usuario">
          <form className="edicion" onSubmit={cambiarClave}>
            <p className="tx">{elegido.nombre || elegido.user}<small>Usuario {elegido.user} · {ROLES[elegido.rol] || elegido.rol}</small></p>
            <label htmlFor="clave">Contraseña nueva (mínimo 8 caracteres)</label>
            <CampoClave id="clave" autoComplete="new-password" minLength={8} required {...campo("password")} />
            <button className="btn" disabled={enviando}>{enviando ? "Enviando..." : "Cambiar contraseña"}</button>
            <button type="button" className="secundario" disabled={enviando} onClick={() => { cerrar(); setAviso(null); }}>Volver</button>
            {elegido.user !== yo && (
              <button type="button" className="enlace peligro" disabled={enviando}
                onClick={() => confirmacion.current.showModal()}>Eliminar usuario</button>
            )}
          </form>
          <dialog ref={confirmacion} className="confirmacion" aria-labelledby="pregunta">
            <h2 id="pregunta">¿Seguro que quieres eliminar este usuario?</h2>
            <p><b>{elegido.nombre || elegido.user}</b>Usuario {elegido.user}</p>
            {elegido.rol === "vendedor" && elegido.zona && (
              <p>{typeof suyos === "number" ? `Clientes que quedarán sin asignar: ${suyos}.` : "Sus clientes quedarán sin asignar."}</p>
            )}
            <p>No se puede deshacer.</p>
            {/* Cancelar va primero para que reciba el foco y Enter no borre */}
            <button type="button" className="btn" onClick={() => confirmacion.current.close()}>Cancelar</button>
            <button type="button" className="enlace peligro" onClick={eliminar}>Sí, eliminar</button>
          </dialog>
        </main>
      ) : (
        <main className="hoja" key="lista">
          {errorCarga && <p className="aviso mal" role="alert">{errorCarga}</p>}
          {!usuarios && !errorCarga && <Esqueleto />}
          {usuarios && (
            <div className="resumen">
              <p className="cuenta">{usuarios.length === 1 ? "1 usuario" : `${usuarios.length} usuarios`}</p>
              <button type="button" className="enlace" onClick={() => abrir({ nuevo: 1 })}>
                <Icono n="plus" /> Crear usuario
              </button>
            </div>
          )}
          <div className="tarjetas">
            {usuarios?.slice().sort((a, b) => (a.nombre || a.user).localeCompare(b.nombre || b.user)).map((u) => (
              <button type="button" className="item" key={u.user} onClick={() => abrir({ usuario: u.user })}>
                <b className="ini">{iniciales(u.nombre || u.user)}</b>
                <span className="tx">{u.nombre || u.user}<small>Usuario {u.user} · {ROLES[u.rol] || u.rol}</small></span>
                {u.rol === "vendedor" && !u.zona ? <span className="marcador">Sin zona</span> : <Icono n="next" />}
              </button>
            ))}
          </div>
        </main>
      )}
      {aviso && <div className="pie"><p className={`aviso ${aviso.mal ? "mal" : "bien"}`} role="alert">{aviso.texto}</p></div>}
      <PestanasAdmin />
    </div>
  );
};

export default AdminUsuarios;
