// Pantalla "Clientes" del administrador.
// Guarda los datos y habla con el servidor; la lista y el formulario solo muestran.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { SIN_ASIGNAR, sinAsignar, zonasDe } from "../usuarios";
import { normal } from "../formato";
import FormularioCliente from "./FormularioCliente";
import ListaClientes from "./ListaClientes";
import { Aviso, Encabezado, PestanasAdmin } from "./ui";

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

  // El cliente abierto vive en la URL, así "atrás" vuelve a la lista
  const abierto =
    borrador &&
    (borrador.nuevo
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

  // Filtro por vendedor y por texto (nombre o código)
  const visibles = (clientes || [])
    .filter(
      (c) =>
        (!zona || (zona === SIN_ASIGNAR ? sinAsignar(c, zonas) : c.zona === zona)) &&
        `${normal(c.nombre)} ${c.codigo}`.includes(normal(busqueda)),
    )
    .sort(porVisita);

  // Envía un cambio y, solo si el servidor lo acepta, lo aplica a la lista sin volver a pedirla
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
      return setAviso({
        mal: true,
        texto: repetido ? `El código ${codigo} ya es de ${repetido.nombre}.` : "Escribe el código y el nombre.",
      });
    }
    enviar(
      "/saveCliente",
      { Hoja1: [{ CODIGO: codigo, nombre, zona }] },
      (todos) => [...todos, { codigo, nombre, zona }],
      `Cliente ${nombre} creado.`,
    );
  };

  const guardar = (e) => {
    e.preventDefault();
    const nuevo = { ...editando, nombre: editando.nombre.trim().normalize("NFC").toUpperCase() };
    if (editando.nuevo) return crear(nuevo);
    enviar(
      "/editarCliente",
      { codigo: nuevo.codigo, nombre: nuevo.nombre, zona: nuevo.zona },
      (todos) => todos.map((c) => (c.codigo === nuevo.codigo ? nuevo : c)),
      `Cliente ${nuevo.nombre} actualizado.`,
    );
  };

  // El nombre guardado, no el que se esté escribiendo en el formulario
  const original = clientes?.find((c) => c.codigo === editando?.codigo);

  const eliminar = () => {
    enviar(
      "/eliminarCliente",
      { codigo: original.codigo },
      (todos) => todos.filter((c) => c.codigo !== original.codigo),
      `Cliente ${original.nombre} eliminado.`,
    );
  };

  return (
    <div className="pantalla ancha">
      <Encabezado
        titulo={editando ? (editando.nuevo ? "Nuevo cliente" : "Editar cliente") : "Clientes"}
        sub="Administración"
      />
      {editando ? (
        <FormularioCliente
          cliente={editando}
          original={original}
          zonas={zonas}
          enviando={enviando}
          onCambiar={(c) => {
            setBorrador(c);
            setAviso(null);
          }}
          onGuardar={guardar}
          onCancelar={() => {
            cerrar();
            setAviso(null);
          }}
          onEliminar={eliminar}
        />
      ) : (
        <ListaClientes
          ref={lista}
          clientes={clientes}
          visibles={visibles}
          zonas={zonas}
          error={errorCarga}
          busqueda={busqueda}
          onBuscar={setBusqueda}
          zona={zona}
          onZona={setZona}
          onAbrir={abrir}
          onClientes={setClientes}
          onAviso={setAviso}
        />
      )}
      {/* Fuera del scroll para que se vea aunque la lista esté abajo */}
      {aviso && (
        <div className="pie">
          <Aviso mal={aviso.mal}>{aviso.texto}</Aviso>
        </div>
      )}
      <PestanasAdmin />
    </div>
  );
};

export default AdminClientes;
