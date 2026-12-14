import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { SIN_ASIGNAR, sinAsignar, zonasDe } from "../usuarios";
import { Encabezado, Esqueleto, Icono, PestanasAdmin, Vacio, iniciales } from "./ui";

const normal = (t = "") => t.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
const fecha = (iso) => iso.split("-").reverse().join("/");
// Visita más reciente primero; las fechas vienen AAAA-MM-DD y sin visita queda al final
const porVisita = (a, b) =>
  (b.ultimaVisita || "").localeCompare(a.ultimaVisita || "") || (a.nombre || "").localeCompare(b.nombre || "");

const AdminClientes = () => {
  const [clientes, setClientes] = useState(null); // null = cargando
  const [busqueda, setBusqueda] = useState("");
  const [zona, setZona] = useState("");
  const [zonas, setZonas] = useState([]);
  const [borrador, setBorrador] = useState(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const lista = useRef(null);
  const posicion = useRef(0);
  const confirmacion = useRef(null);

  // El cliente abierto vive en la URL, así "atrás" vuelve a la lista
  const abierto = borrador && (borrador.nuevo
    ? params.has("nuevo")
    : params.get("editar") === borrador.codigo && clientes?.some((c) => c.codigo === borrador.codigo));
  const editando = abierto ? borrador : null;

  useLayoutEffect(() => {
    if (!editando && lista.current) lista.current.scrollTop = posicion.current;
  }, [editando]);

  const abrir = (c) => {
    posicion.current = lista.current.scrollTop;
    setBorrador({ ...c, nombre: c.nombre || "", zona: c.zona || "" });
    setParams(c.nuevo ? { nuevo: 1 } : { editar: c.codigo });
    setAviso(null);
  };
  const cerrar = () => navigate(-1);

  useEffect(() => {
    api("/buscar", { name: "" })
      .then((data) => setClientes(data.clientes || []))
      .catch((err) => setErrorCarga(err.message));
    api("/listarUsuarios", {})
      .then((d) => setZonas(zonasDe(d.usuarios)))
      .catch((err) => setAviso({ mal: true, texto: `No se cargó la lista de vendedores. ${err.message}` }));
  }, []);

  const visibles = (clientes || [])
    .filter((c) => (!zona || (zona === SIN_ASIGNAR ? sinAsignar(c, zonas) : c.zona === zona)) && `${normal(c.nombre)} ${c.codigo}`.includes(normal(busqueda)))
    .sort(porVisita);

  const enviar = async (ruta, cuerpo, cambiar, texto) => {
    setEnviando(true);
    setAviso(null);
    try {
      await api(ruta, cuerpo);
      setClientes(cambiar);
      cerrar();
      setAviso({ texto });
    } catch (err) {
      setAviso({ mal: true, texto: err.message });
    } finally {
      setEnviando(false);
    }
  };

  const crear = ({ nombre, zona, codigo: escrito }) => {
    const codigo = escrito.trim();
    // /saveCliente sobrescribe sin avisar: un código repetido borraría los datos del otro cliente
    const repetido = clientes.find((c) => c.codigo === codigo);
    if (!codigo || !nombre || repetido) {
      return setAviso({ mal: true, texto: repetido ? `El código ${codigo} ya es de ${repetido.nombre}.` : "Escribe el código y el nombre." });
    }
    enviar("/saveCliente", { Hoja1: [{ CODIGO: codigo, nombre, zona }] },
      (todos) => [...todos, { codigo, nombre, zona }],
      `Cliente ${nombre} creado.`);
  };

  const guardar = (e) => {
    e.preventDefault();
    const nuevo = { ...editando, nombre: editando.nombre.trim().normalize("NFC").toUpperCase() };
    if (editando.nuevo) return crear(nuevo);
    enviar("/editarCliente", { codigo: nuevo.codigo, nombre: nuevo.nombre, zona: nuevo.zona },
      (todos) => todos.map((c) => (c.codigo === nuevo.codigo ? nuevo : c)),
      `Cliente ${nuevo.nombre} actualizado.`);
  };

  // El nombre guardado, no el que se esté escribiendo en el formulario
  const original = clientes?.find((c) => c.codigo === editando?.codigo);

  const eliminar = () => {
    confirmacion.current.close();
    enviar("/eliminarCliente", { codigo: original.codigo },
      (todos) => todos.filter((c) => c.codigo !== original.codigo),
      `Cliente ${original.nombre} eliminado.`);
  };

  return (
    <div className="pantalla ancha">
      <Encabezado titulo={editando ? (editando.nuevo ? "Nuevo cliente" : "Editar cliente") : "Clientes"} sub="Administración" />
      {editando ? (
        <main className="hoja" key="editar">
          <form className="edicion" onSubmit={guardar}>
            {editando.nuevo ? (
              <>
                <label htmlFor="codigo">Código</label>
                <input id="codigo" className="campo" required autoComplete="off" value={editando.codigo}
                  onChange={(e) => { setBorrador({ ...editando, codigo: e.target.value }); setAviso(null); }} />
              </>
            ) : <span className="etiqueta">Código {editando.codigo}</span>}
            <label htmlFor="nombre">Nombre</label>
            <textarea id="nombre" className="campo" rows="3" required value={editando.nombre}
              onChange={(e) => setBorrador({ ...editando, nombre: e.target.value.replace(/\n/g, " ") })} />
            <label htmlFor="zona">Vendedor (zona)</label>
            <select id="zona" className="campo" required value={editando.zona}
              onChange={(e) => setBorrador({ ...editando, zona: e.target.value })}>
              <option value="">Elige un vendedor</option>
              {/* Una zona que no esté en la lista se conserva como opción */}
              {[...new Set([SIN_ASIGNAR, ...zonas, editando.zona])].filter(Boolean)
                .map((z) => <option key={z} value={z}>{z === SIN_ASIGNAR ? "Sin asignar" : z}</option>)}
            </select>
            <button className="btn" disabled={enviando}>{enviando ? "Enviando..." : "Guardar"}</button>
            <button type="button" className="secundario" disabled={enviando}
              onClick={() => { cerrar(); setAviso(null); }}>Cancelar</button>
            {!editando.nuevo && (
              <button type="button" className="enlace peligro" disabled={enviando}
                onClick={() => confirmacion.current.showModal()}>Eliminar cliente</button>
            )}
          </form>
          {original && (
            <dialog ref={confirmacion} className="confirmacion" aria-labelledby="pregunta">
              <h2 id="pregunta">¿Seguro que quieres eliminar este cliente?</h2>
              <p><b>{original.nombre}</b>Código {original.codigo}</p>
              <p>No se puede deshacer.</p>
              {/* Cancelar va primero para que reciba el foco y Enter no borre */}
              <button type="button" className="btn" onClick={() => confirmacion.current.close()}>Cancelar</button>
              <button type="button" className="enlace peligro" onClick={eliminar}>Sí, eliminar</button>
            </dialog>
          )}
        </main>
      ) : (
        <main className="hoja" key="lista" ref={lista}>
          <div className="buscador">
            <div className="campo">
              <Icono n="search" />
              <input type="search" aria-label="Buscar por nombre o código" placeholder="Buscar por nombre o código"
                value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
            <select className="campo" aria-label="Filtrar por vendedor" value={zona} onChange={(e) => setZona(e.target.value)}>
              <option value="">Todos los vendedores</option>
              <option value={SIN_ASIGNAR}>Sin asignar ({(clientes || []).filter((c) => sinAsignar(c, zonas)).length})</option>
              {zonas.map((z) => <option key={z}>{z}</option>)}
            </select>
          </div>
          {errorCarga && <p className="aviso mal" role="alert">{errorCarga}</p>}
          {!clientes && !errorCarga && <Esqueleto />}
          {/* Sin la lista no se puede comprobar si el código ya existe */}
          {clientes && (
            <div className="resumen">
              <p className="cuenta">{visibles.length === 1 ? "1 cliente" : `${visibles.length} clientes`}</p>
              <button type="button" className="enlace" onClick={() => abrir({ nuevo: true, codigo: "" })}>
                <Icono n="plus" /> Agregar cliente
              </button>
            </div>
          )}
          {clientes && visibles.length === 0 && (
            <Vacio icono="search" titulo="Ningún cliente coincide">Revisa el nombre, el código o el vendedor elegido.</Vacio>
          )}
          <div className="tarjetas">
            {visibles.map((c) => (
              <button type="button" className="item" key={c.codigo} onClick={() => abrir(c)}>
                <b className="ini">{iniciales(c.nombre)}</b>
                <span className="tx">{c.nombre}<small>Código {c.codigo} · {sinAsignar(c) ? "Sin asignar" : c.zona}</small></span>
                {c.ultimaVisita
                  ? <span className="marcador si">{fecha(c.ultimaVisita)}</span>
                  : <span className="marcador">No visitado</span>}
              </button>
            ))}
          </div>
        </main>
      )}
      {/* Fuera del scroll para que se vea aunque la lista esté abajo */}
      {aviso && <div className="pie"><p className={`aviso ${aviso.mal ? "mal" : "bien"}`} role="alert">{aviso.texto}</p></div>}
      <PestanasAdmin />
    </div>
  );
};

export default AdminClientes;
