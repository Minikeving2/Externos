import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Encabezado, Icono, Pestanas, iniciales } from "./ui";

const normal = (t = "") => t.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
const fecha = (iso) => iso.split("-").reverse().join("/");

const PanelClientes = () => {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState(null); // null = cargando
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState("");

  // Se traen todos una vez y se filtra en el celular
  useEffect(() => {
    api("/panelclientes", { name: "", vendedor: localStorage.getItem("username") })
      .then((data) => setClientes(data.clientes || []))
      .catch((err) => { setClientes([]); setError(err.message); });
  }, []);

  const todos = clientes || [];
  const visitados = todos.filter((c) => c.visita === "VISITADO").length;
  const visibles = todos.filter((c) => normal(c.nombre).includes(normal(busqueda)));
  const mes = new Date().toLocaleDateString("es-CO", { month: "long", year: "numeric" });

  return (
    <div className="pantalla">
      <Encabezado titulo="Mis clientes" sub={mes}>
        {todos.length > 0 && (
          <div className="avance">
            <span><b>{visitados}</b> de {todos.length} visitados</span>
            <progress value={visitados} max={todos.length} />
          </div>
        )}
      </Encabezado>
      <main className="hoja">
        <div className="campo">
          <Icono n="search" />
          <input type="search" aria-label="Buscar cliente" placeholder="Buscar cliente" value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        {error && <p className="aviso mal" role="alert">{error}</p>}
        {!clientes && <p className="cuenta">Cargando clientes...</p>}
        {clientes && !error && visibles.length === 0 && <p className="cuenta">No hay clientes para mostrar.</p>}
        {visibles.map((c) => (
          <button type="button" className="item" key={c.codigo}
            onClick={() => navigate("/vendedor-dashboard", { state: { cliente: { nombre: c.nombre, codigo: c.codigo } } })}>
            <b className="ini">{iniciales(c.nombre)}</b>
            <span className="tx">
              {c.nombre}
              <small>{c.ultimaVisita ? `Última: ${fecha(c.ultimaVisita)}` : "Sin visitas registradas"}</small>
            </span>
            {c.visita === "VISITADO"
              ? <span className="marcador si"><Icono n="check" s={12} /> Visitado</span>
              : <span className="marcador">Pendiente</span>}
          </button>
        ))}
      </main>
      <Pestanas />
    </div>
  );
};

export default PanelClientes;
