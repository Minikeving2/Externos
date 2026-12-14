// "Nueva visita": el vendedor elige cliente y tipo, y se guarda con su ubicación.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api";
import BuscarCliente from "./BuscarCliente";
import { iniciales } from "../formato";
import { Aviso, Encabezado, Icono, Pestanas } from "./ui";

const TIPOS = [
  ["RECAUDO CARTERA", "Recaudo cartera", "money"],
  ["CLIENTE CONTADO", "Cliente contado", "bag"],
  ["CLIENTE NUEVO", "Cliente nuevo", "plus"],
  ["VISITA CHECK LIST - OTRO", "Check list u otro", "list"],
];
const SIN_CLIENTE = { nombre: "", codigo: "" };

// La geolocalización del navegador usa callbacks: aquí se convierte en promesa
const ubicacion = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Este dispositivo no permite obtener la ubicación."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitud: coords.latitude, longitud: coords.longitude }),
      () => reject(new Error("No se pudo obtener la ubicación. Activa el GPS, da permiso e intenta de nuevo.")),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  });

const dos = (n) => String(n).padStart(2, "0");

const VendedorDashboard = () => {
  const { state } = useLocation(); // cliente elegido desde "Mis clientes"
  // El borrador sobrevive a una sesión vencida o a que el celular recargue la página
  const clave = `borrador:${localStorage.getItem("username")}`;
  const [borrador] = useState(() => JSON.parse(localStorage.getItem(clave) || "{}"));
  const [cliente, setCliente] = useState(state?.cliente || borrador.cliente || SIN_CLIENTE);
  const [observacion, setObservacion] = useState(borrador.observacion || "");
  const [tipoVisita, setTipoVisita] = useState(borrador.tipoVisita || "");
  const [buscando, setBuscando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    // Tras el 401 ya no hay username: no se escribe bajo otra clave
    if (localStorage.getItem("username")) {
      localStorage.setItem(clave, JSON.stringify({ cliente, observacion, tipoVisita }));
    }
  }, [clave, cliente, observacion, tipoVisita]);

  // La fecha y la hora que valen son las del servidor (ver la Lambda saveVisita)
  const guardar = async (e) => {
    e.preventDefault();
    if (!cliente.nombre) return setAviso({ mal: true, texto: "Primero elige el cliente." });
    setAviso(null);
    setGuardando(true);
    const ahora = new Date();
    try {
      await api("/saveVisita", {
        clienteNombre: cliente.nombre,
        clienteCodigo: cliente.codigo,
        fecha: `${dos(ahora.getDate())}/${dos(ahora.getMonth() + 1)}/${ahora.getFullYear()}`,
        hora: `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`,
        ...(await ubicacion()),
        vendedor: localStorage.getItem("username"),
        observacion,
        tipoVisita,
      });
      setCliente(SIN_CLIENTE);
      setObservacion("");
      setTipoVisita("");
      setAviso({ texto: `Visita a ${cliente.nombre} guardada.` });
    } catch (err) {
      setAviso({ mal: true, texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  if (buscando)
    return (
      <BuscarCliente
        onVolver={() => setBuscando(false)}
        onElegir={(c) => {
          setCliente(c);
          setAviso(null);
          setBuscando(false);
        }}
      />
    );

  const hoy = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });

  return (
    <form className="pantalla" onSubmit={guardar}>
      <Encabezado titulo="Nueva visita" sub={hoy} />
      <main className="hoja">
        <span className="etiqueta">Cliente</span>
        <button type="button" className="campo selector" onClick={() => setBuscando(true)}>
          {cliente.nombre ? <b className="ini">{iniciales(cliente.nombre)}</b> : <Icono n="search" />}
          {cliente.nombre ? (
            <span className="tx">
              {cliente.nombre}
              <small>{cliente.codigo ? `Código ${cliente.codigo}` : "Escrito a mano"}</small>
            </span>
          ) : (
            <span>Buscar o escribir nombre</span>
          )}
        </button>

        <span className="etiqueta" id="tipo">
          Tipo de impacto
        </span>
        <div className="dos" role="group" aria-labelledby="tipo">
          {TIPOS.map(([valor, texto, icono]) => (
            <button
              type="button"
              key={valor}
              className="opcion"
              aria-pressed={tipoVisita === valor}
              onClick={() => setTipoVisita(tipoVisita === valor ? "" : valor)}
            >
              <Icono n={icono} s={26} />
              {texto}
              {tipoVisita === valor && (
                <em>
                  <Icono n="check" s={14} />
                </em>
              )}
            </button>
          ))}
        </div>

        <label htmlFor="obs">Observación</label>
        <textarea
          id="obs"
          className="campo"
          rows="3"
          placeholder="Opcional"
          value={observacion}
          onChange={(e) => setObservacion(e.target.value)}
        />
      </main>
      <div className="pie">
        {aviso && (
          <Aviso mal={aviso.mal}>
            {!aviso.mal && <Icono n="check" s={18} />} {aviso.texto}
          </Aviso>
        )}
        <button className="btn" disabled={guardando}>
          {guardando ? <span className="giro" aria-hidden="true" /> : <Icono n="pin" />}
          {guardando ? "Guardando..." : "Guardar visita"}
        </button>
        <small>Se guardará tu ubicación actual</small>
      </div>
      <Pestanas />
    </form>
  );
};

export default VendedorDashboard;
