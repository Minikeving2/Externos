// "Actualizar desde Excel": el archivo es la lista oficial de clientes activos.
// Primero muestra qué va a cambiar; al confirmar descarga un respaldo y aplica.
import { useRef, useState } from "react";
import { api } from "../api";
import { comparar, leerExcel } from "../importar";
import { SIN_ASIGNAR } from "../usuarios";
import { Aviso, Icono } from "./ui";

const buscarTodos = async () => (await api("/buscar", { name: "" })).clientes || [];

const ImportarClientes = ({ zonas, onClientes, onAviso }) => {
  const [plan, setPlan] = useState(null);
  const [avance, setAvance] = useState("");
  const archivo = useRef(null);
  const dialogo = useRef(null);

  const elegir = async (e) => {
    const [elegido] = e.target.files;
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!elegido) return;
    onAviso(null);
    try {
      const XLSX = await import("xlsx");
      const excel = leerExcel(XLSX, await elegido.arrayBuffer());
      // Se compara contra lo que hay ahora en el servidor, no contra la lista en pantalla
      const actuales = await buscarTodos();
      setPlan({ actuales, ...comparar(actuales, excel) });
      dialogo.current.showModal();
    } catch (err) {
      onAviso({ mal: true, texto: err.message });
    }
  };

  const respaldar = async () => {
    const XLSX = await import("xlsx");
    const libro = XLSX.utils.book_new();
    const filas = plan.actuales.map((c) => ({
      CODIGO: c.codigo,
      nombre: c.nombre,
      zona: c.zona,
      direccion: c.direccion,
      ultimaVisita: c.ultimaVisita,
    }));
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas), "Clientes");
    XLSX.writeFile(libro, `respaldo_clientes_${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.xlsx`);
  };

  const aplicar = async () => {
    const { crear, actualizar, eliminar } = plan;
    // /saveCliente no guarda la dirección con seguridad: a los nuevos se les pone editando
    const editar = [...actualizar, ...crear.filter((c) => c.direccion)];
    const total = crear.length + editar.length + eliminar.length;
    let hechos = 0;
    const paso = (n) => setAvance(`${(hechos += n)} de ${total}`);
    try {
      paso(0);
      await respaldar();
      // Se elimina al final: si algo falla antes, no se ha borrado nada
      for (let i = 0; i < crear.length; i += 25) {
        const grupo = crear.slice(i, i + 25);
        await api("/saveCliente", { Hoja1: grupo.map(({ codigo, nombre, zona }) => ({ CODIGO: codigo, nombre, zona })) });
        paso(grupo.length);
      }
      for (const c of editar) {
        await api("/editarCliente", c);
        paso(1);
      }
      for (const { codigo } of eliminar) {
        await api("/eliminarCliente", { codigo }).catch((err) => {
          if (err.status !== 404) throw err; // ya no existía
        });
        paso(1);
      }
      onAviso({ texto: "Clientes actualizados desde el Excel." });
    } catch (err) {
      onAviso({ mal: true, texto: `Se detuvo en ${hechos} de ${total}: ${err.message} Vuelve a subir el mismo archivo.` });
    }
    dialogo.current.close();
    setAvance("");
    await buscarTodos().then(onClientes, (err) => onAviso({ mal: true, texto: err.message }));
  };

  const nuevasZonas = plan
    ? [...new Set([...plan.crear, ...plan.actualizar].map((c) => c.zona))].filter(
        (z) => z !== SIN_ASIGNAR && zonas.length && !zonas.includes(z),
      )
    : [];
  const sinCambios = plan && !plan.crear.length && !plan.actualizar.length && !plan.eliminar.length;

  return (
    <>
      <button type="button" className="enlace" onClick={() => archivo.current.click()}>
        <Icono n="list" /> Actualizar desde Excel
      </button>
      <input ref={archivo} type="file" accept=".xlsx,.xls" hidden onChange={elegir} />
      <dialog
        ref={dialogo}
        className="confirmacion"
        aria-labelledby="importar-titulo"
        onCancel={(e) => avance && e.preventDefault()}
      >
        {plan && (
          <>
            <h2 id="importar-titulo">{sinCambios ? "No hay cambios" : "Revisa antes de actualizar"}</h2>
            <p>
              Se crean {plan.crear.length}, se actualizan {plan.actualizar.length} y se eliminan {plan.eliminar.length}.
            </p>
            {nuevasZonas.length > 0 && <Aviso mal>Zonas sin vendedor: {nuevasZonas.join(", ")}.</Aviso>}
            {plan.eliminar.length > 0 && (
              <>
                <p>Se eliminarán (no se puede deshacer):</p>
                <ul>
                  {plan.eliminar.map((c) => (
                    <li key={c.codigo}>
                      {c.codigo} · {c.nombre}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {avance && <p role="status">Actualizando {avance}. No cierres la página.</p>}
            {/* Cancelar va primero para que reciba el foco y Enter no borre */}
            <button type="button" className="btn" disabled={!!avance} onClick={() => dialogo.current.close()}>
              {sinCambios ? "Cerrar" : "Cancelar"}
            </button>
            {!sinCambios && (
              <button type="button" className="enlace peligro" disabled={!!avance} onClick={aplicar}>
                Descargar respaldo y actualizar
              </button>
            )}
          </>
        )}
      </dialog>
    </>
  );
};

export default ImportarClientes;
