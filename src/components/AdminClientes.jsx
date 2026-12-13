import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { VENDEDORES } from "../vendedores";
import { Encabezado, Icono, PestanasAdmin, iniciales } from "./ui";

const ZONAS = VENDEDORES.map(([, nombre]) => nombre);
const normal = (t = "") => t.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
const fecha = (iso) => iso.split("-").reverse().join("/");
// Visita más reciente primero; las fechas vienen AAAA-MM-DD y sin visita queda al final
const porVisita = (a, b) =>
  (b.ultimaVisita || "").localeCompare(a.ultimaVisita || "") || (a.nombre || "").localeCompare(b.nombre || "");

const AdminClientes = () => {
  const [clientes, setClientes] = useState(null); // null = cargando
  const [busqueda, setBusqueda] = useState("");
  const [zona, setZona] = useState("");
  const [borrador, setBorrador] = useState(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const lista = useRef(null);
  const posicion = useRef(0);

  // El cliente abierto vive en la URL, así "atrás" vuelve a la lista
  const editando = borrador && params.get("editar") === borrador.codigo &&
    clientes?.some((c) => c.codigo === borrador.codigo) ? borrador : null;

  useLayoutEffect(() => {
    if (!editando && lista.current) lista.current.scrollTop = posicion.current;
  }, [editando]);

  const abrir = (c) => {
    posicion.current = lista.current.scrollTop;
    setBorrador({ ...c, nombre: c.nombre || "", zona: c.zona || "" });
    setParams({ editar: c.codigo });
    setAviso(null);
  };
  const cerrar = () => navigate(-1);

  useEffect(() => {
    api("/buscar", { name: "" })
      .then((data) => setClientes(data.clientes || []))
      .catch((err) => setErrorCarga(err.message));
  }, []);

  const visibles = (clientes || [])
    .filter((c) => (!zona || c.zona === zona) && `${normal(c.nombre)} ${c.codigo}`.includes(normal(busqueda)))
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

  const guardar = (e) => {
    e.preventDefault();
    const nuevo = { ...editando, nombre: editando.nombre.trim().normalize("NFC").toUpperCase() };
    enviar("/editarCliente", { codigo: nuevo.codigo, nombre: nuevo.nombre, zona: nuevo.zona },
      (todos) => todos.map((c) => (c.codigo === nuevo.codigo ? nuevo : c)),
      `Cliente ${nuevo.nombre} actualizado.`);
  };

  const eliminar = () => {
    const original = clientes.find((c) => c.codigo === editando.codigo);
    if (!window.confirm(`¿Eliminar a ${original.nombre} (código ${original.codigo})? No se puede deshacer.`)) return;
    enviar("/eliminarCliente", { codigo: original.codigo },
      (todos) => todos.filter((c) => c.codigo !== original.codigo),
      `Cliente ${original.nombre} eliminado.`);
  };

  return (
    <div className="pantalla ancha">
      <Encabezado titulo={editando ? "Editar cliente" : "Clientes"} sub="Administración" />
      {editando ? (
        <main className="hoja" key="editar">
          <form className="edicion" onSubmit={guardar}>
            <span className="etiqueta">Código {editando.codigo}</span>
            <label htmlFor="nombre">Nombre</label>
            <textarea id="nombre" className="campo" rows="3" required value={editando.nombre}
              onChange={(e) => setBorrador({ ...editando, nombre: e.target.value.replace(/\n/g, " ") })} />
            <label htmlFor="zona">Vendedor (zona)</label>
            <select id="zona" className="campo" required value={editando.zona}
              onChange={(e) => setBorrador({ ...editando, zona: e.target.value })}>
              <option value="">Elige un vendedor</option>
              {/* Una zona que no esté en la lista se conserva como opción */}
              {[...new Set([...ZONAS, editando.zona])].filter(Boolean).map((z) => <option key={z}>{z}</option>)}
            </select>
            <button className="btn" disabled={enviando}>{enviando ? "Enviando..." : "Guardar"}</button>
            <button type="button" className="enlace" disabled={enviando}
              onClick={() => { cerrar(); setAviso(null); }}>Cancelar</button>
            <button type="button" className="enlace peligro" disabled={enviando} onClick={eliminar}>Eliminar cliente</button>
          </form>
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
              {ZONAS.map((z) => <option key={z}>{z}</option>)}
            </select>
          </div>
          {errorCarga && <p className="aviso mal" role="alert">{errorCarga}</p>}
          {!clientes && !errorCarga && <p className="cuenta">Cargando clientes...</p>}
          {clientes && <p className="cuenta">{visibles.length === 1 ? "1 cliente" : `${visibles.length} clientes`}</p>}
          <div className="tarjetas">
            {visibles.map((c) => (
              <button type="button" className="item" key={c.codigo} onClick={() => abrir(c)}>
                <b className="ini">{iniciales(c.nombre)}</b>
                <span className="tx">{c.nombre}<small>Código {c.codigo} · {c.zona || "Sin zona"}</small></span>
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
