// "Mis clientes": los clientes del vendedor y cuáles le faltan por visitar este mes.
// Tocar uno abre una visita nueva con ese cliente ya elegido.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { fecha, iniciales, normal } from "../formato";
import { Encabezado, Esqueleto, Icono, Pestanas, Vacio } from "./ui";

const FILTROS = [
  ["", "Todos"],
  ["PENDIENTE", "Pendientes"],
  ["VISITADO", "Visitados"],
];
const estado = (c) => (c.visita === "VISITADO" ? "VISITADO" : "PENDIENTE");

const PanelClientes = () => {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState(null); // null = cargando
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("");

  // Se traen todos una vez y se filtra en el celular
  useEffect(() => {
    api("/panelclientes", { name: "", vendedor: localStorage.getItem("username") })
      .then((data) => setClientes(data.clientes || []))
      .catch((err) => {
        setClientes([]);
        setError(err.message);
      });
  }, []);

  const todos = clientes || [];
  const visitados = todos.filter((c) => c.visita === "VISITADO").length;
  // Lo pendiente primero: es lo que falta por hacer este mes
  const visibles = todos
    .filter((c) => (!filtro || estado(c) === filtro) && normal(c.nombre).includes(normal(busqueda)))
    .sort((a, b) => (estado(a) === "VISITADO") - (estado(b) === "VISITADO"));
  const mes = new Date().toLocaleDateString("es-CO", { month: "long", year: "numeric" });

  return (
    <div className="pantalla">
      <Encabezado titulo="Mis clientes" sub={mes}>
        {todos.length > 0 && (
          <div className="avance">
            <span>
              <b>{visitados}</b> de {todos.length} visitados
            </span>
            <progress value={visitados} max={todos.length} />
          </div>
        )}
      </Encabezado>
      <main className="hoja">
        <div className="campo">
          <Icono n="search" />
          <input
            type="search"
            aria-label="Buscar cliente"
            placeholder="Buscar cliente"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        {todos.length > 0 && (
          <div className="filtro" role="group" aria-label="Filtrar por estado">
            {FILTROS.map(([valor, texto]) => (
              <button type="button" key={texto} aria-pressed={filtro === valor} onClick={() => setFiltro(valor)}>
                {texto} <span>{valor ? todos.filter((c) => estado(c) === valor).length : todos.length}</span>
              </button>
            ))}
          </div>
        )}
        {error && (
          <p className="aviso mal" role="alert">
            {error}
          </p>
        )}
        {!clientes && <Esqueleto />}
        {clientes &&
          !error &&
          visibles.length === 0 &&
          (filtro === "PENDIENTE" && !busqueda && todos.length > 0 ? (
            <Vacio icono="check" titulo="Ya visitaste a todos">
              No queda ningún cliente pendiente este mes.
            </Vacio>
          ) : (
            <Vacio icono="users" titulo="No hay clientes para mostrar" />
          ))}
        {visibles.map((c) => (
          <button
            type="button"
            className="item"
            key={c.codigo}
            onClick={() =>
              navigate("/vendedor-dashboard", { state: { cliente: { nombre: c.nombre, codigo: c.codigo } } })
            }
          >
            <b className="ini">{iniciales(c.nombre)}</b>
            <span className="tx">
              {c.nombre}
              {c.direccion && <small>{c.direccion}</small>}
              <small>{c.ultimaVisita ? `Última: ${fecha(c.ultimaVisita)}` : "Sin visitas registradas"}</small>
            </span>
            {c.visita === "VISITADO" ? (
              <span className="marcador si">
                <Icono n="check" s={12} /> Visitado
              </span>
            ) : (
              <span className="marcador">Pendiente</span>
            )}
          </button>
        ))}
      </main>
      <Pestanas />
    </div>
  );
};

export default PanelClientes;
