// "Reporte" del administrador: visitas por vendedor y fechas, con exportación a Excel.
import { useEffect, useState } from "react";
import { api, memoria } from "../api";
import { fecha } from "../formato";
import { vendedoresDe } from "../usuarios";
import { Encabezado, Esqueleto, Icono, PestanasAdmin, Vacio } from "./ui";

// Fecha local en AAAA-MM-DD, el formato que usa <input type="date">
const aISO = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const RANGOS = [
  ["Hoy", (d) => d],
  ["Últimos 7 días", (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6)],
  ["Este mes", (d) => new Date(d.getFullYear(), d.getMonth(), 1)],
];

const AdminDashboard = () => {
  const [vendedor, setVendedor] = useState(memoria.reporte?.vendedor || "");
  const [fechaInicio, setFechaInicio] = useState(memoria.reporte?.fechaInicio || "");
  const [fechaFin, setFechaFin] = useState(memoria.reporte?.fechaFin || "");
  const [visitas, setVisitas] = useState(memoria.reporte?.visitas || null); // null = sin consultar
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  // En pantalla se omite lo que ya fija el filtro consultado; el Excel lleva todo
  const [fijo, setFijo] = useState(memoria.reporte?.fijo || { vendedor: false, fecha: false });

  const [vendedores, setVendedores] = useState([]);
  const [errorLista, setErrorLista] = useState("");
  // Un usuario eliminado ya no está en la lista: se muestra su código
  const nombreDe = (codigo) => vendedores.find(([v]) => v === codigo)?.[1] || codigo;

  useEffect(() => {
    api("/listarUsuarios", {})
      .then((d) => setVendedores(vendedoresDe(d.usuarios)))
      .catch((err) => setErrorLista(err.message));
  }, []);

  useEffect(() => {
    memoria.reporte = { vendedor, fechaInicio, fechaFin, visitas, fijo };
  }, [vendedor, fechaInicio, fechaFin, visitas, fijo]);

  const buscar = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError("");
    setVisitas(null);
    try {
      const data = await api("/reporte", {
        vendedor,
        fechaInicio: fecha(fechaInicio),
        fechaFin: fecha(fechaFin),
      });
      // La respuesta es { visita1, visita2, ... }
      const n = (k) => parseInt(k.replace("visita", ""), 10);
      setFijo({ vendedor: vendedor !== "", fecha: fechaInicio === fechaFin });
      setVisitas(
        Object.keys(data)
          .sort((a, b) => n(a) - n(b))
          .map((k) => data[k]),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const hoy = new Date();

  // xlsx pesa mucho: solo se descarga cuando alguien exporta
  const exportarExcel = async () => {
    const XLSX = await import("xlsx");
    const hoja = XLSX.utils.json_to_sheet(
      visitas.map((v) => ({
        Fecha: v.fecha,
        Mes: v.mes,
        Hora: v.hora,
        Vendedor: nombreDe(v.vendedor),
        "Código Cliente": v.clienteCodigo,
        "Nombre Cliente": v.clienteNombre,
        "Tipo de Visita": v.tipoVisita || "",
        Observación: v.observacion,
      })),
    );
    hoja["!cols"] = [12, 12, 10, 18, 18, 80, 18, 150].map((wch) => ({ wch }));
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, "Reporte");
    XLSX.writeFile(libro, `reporte_visitas_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="pantalla ancha">
      <Encabezado titulo="Reporte de visitas" sub="Administración" />
      <main className="hoja">
        <div className="filtro rangos" role="group" aria-label="Rangos rápidos de fecha">
          {RANGOS.map(([texto, desde]) => {
            const inicio = aISO(desde(hoy));
            return (
              <button
                type="button"
                key={texto}
                aria-pressed={fechaInicio === inicio && fechaFin === aISO(hoy)}
                onClick={() => {
                  setFechaInicio(inicio);
                  setFechaFin(aISO(hoy));
                }}
              >
                {texto}
              </button>
            );
          })}
        </div>
        <form className="filtros" onSubmit={buscar}>
          <label>
            Vendedor
            <select className="campo" value={vendedor} onChange={(e) => setVendedor(e.target.value)}>
              <option value="">Todos</option>
              {vendedores.map(([v, nombre]) => (
                <option key={v} value={v}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Desde
            <input
              type="date"
              className="campo"
              required
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </label>
          <label>
            Hasta
            <input
              type="date"
              className="campo"
              required
              min={fechaInicio}
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </label>
          <button className="btn" disabled={cargando}>
            <Icono n="search" /> {cargando ? "Buscando..." : "Buscar"}
          </button>
        </form>

        {errorLista && (
          <p className="aviso mal" role="alert">
            No se cargó la lista de vendedores. {errorLista}
          </p>
        )}
        {error && (
          <p className="aviso mal" role="alert">
            {error}
          </p>
        )}
        {cargando && <Esqueleto />}
        {!cargando && !error && !visitas && (
          <Vacio icono="pin" titulo="Consulta las visitas">
            Elige el vendedor y las fechas, y pulsa Buscar.
          </Vacio>
        )}
        {visitas?.length === 0 && (
          <Vacio icono="list" titulo="No hay visitas en esas fechas">
            Prueba con otro rango o con todos los vendedores.
          </Vacio>
        )}
        {visitas?.length > 0 && (
          <>
            <div className="resumen">
              <p className="cuenta">{visitas.length === 1 ? "1 visita" : `${visitas.length} visitas`}</p>
              <button type="button" className="enlace" onClick={exportarExcel}>
                <Icono n="down" s={18} /> Exportar Excel
              </button>
            </div>
            <table>
              <thead>
                <tr>
                  {!fijo.fecha && <th className="f">Fecha</th>}
                  <th className="h">Hora</th>
                  {!fijo.vendedor && <th className="v">Vendedor</th>}
                  <th className="c">Código</th>
                  <th className="n">Cliente</th>
                  <th className="t">Tipo</th>
                  <th className="o">Observación</th>
                  <th className="u">Ubicación</th>
                </tr>
              </thead>
              <tbody>
                {visitas.map((v, i) => (
                  <tr key={v.id || i}>
                    {!fijo.fecha && <td className="f">{v.fecha}</td>}
                    <td className="h">{v.hora}</td>
                    {!fijo.vendedor && <td className="v">{nombreDe(v.vendedor)}</td>}
                    <td className="c">{v.clienteCodigo}</td>
                    <td className="n">{v.clienteNombre}</td>
                    <td className="t">{v.tipoVisita}</td>
                    <td className="o">{v.observacion}</td>
                    <td className="u">
                      <a
                        href={`https://www.google.com/maps?q=${v.latitud},${v.longitud}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ver mapa de ${v.clienteNombre}`}
                      >
                        <Icono n="pin" s={18} /> <span>Ver mapa</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </main>
      <PestanasAdmin />
    </div>
  );
};

export default AdminDashboard;
