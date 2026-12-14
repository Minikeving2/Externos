// Formulario para crear o editar un cliente, con la confirmación de borrado.
import { useRef } from "react";
import { SIN_ASIGNAR } from "../usuarios";

// cliente: lo que se está escribiendo. original: lo guardado (no existe si el cliente es nuevo).
const FormularioCliente = ({ cliente, original, zonas, enviando, onCambiar, onGuardar, onCancelar, onEliminar }) => {
  const confirmacion = useRef(null);
  const campo = (nombre, valor) => onCambiar({ ...cliente, [nombre]: valor });

  return (
    <main className="hoja">
      <form className="edicion" onSubmit={onGuardar}>
        {/* El código es la clave en la base de datos: solo se escribe al crear */}
        {cliente.nuevo ? (
          <>
            <label htmlFor="codigo">Código</label>
            <input
              id="codigo"
              className="campo"
              required
              autoComplete="off"
              value={cliente.codigo}
              onChange={(e) => campo("codigo", e.target.value)}
            />
          </>
        ) : (
          <span className="etiqueta">Código {cliente.codigo}</span>
        )}
        <label htmlFor="nombre">Nombre</label>
        <textarea
          id="nombre"
          className="campo"
          rows="3"
          required
          value={cliente.nombre}
          onChange={(e) => campo("nombre", e.target.value.replace(/\n/g, " "))}
        />
        <label htmlFor="zona">Vendedor (zona)</label>
        <select
          id="zona"
          className="campo"
          required
          value={cliente.zona}
          onChange={(e) => campo("zona", e.target.value)}
        >
          <option value="">Elige un vendedor</option>
          {/* Una zona que no esté en la lista se conserva como opción */}
          {[...new Set([SIN_ASIGNAR, ...zonas, cliente.zona])].filter(Boolean).map((z) => (
            <option key={z} value={z}>
              {z === SIN_ASIGNAR ? "Sin asignar" : z}
            </option>
          ))}
        </select>
        <button className="btn" disabled={enviando}>
          {enviando ? "Enviando..." : "Guardar"}
        </button>
        <button type="button" className="secundario" disabled={enviando} onClick={onCancelar}>
          Cancelar
        </button>
        {!cliente.nuevo && (
          <button
            type="button"
            className="enlace peligro"
            disabled={enviando}
            onClick={() => confirmacion.current.showModal()}
          >
            Eliminar cliente
          </button>
        )}
      </form>
      {original && (
        <dialog ref={confirmacion} className="confirmacion" aria-labelledby="pregunta">
          <h2 id="pregunta">¿Seguro que quieres eliminar este cliente?</h2>
          <p>
            <b>{original.nombre}</b>Código {original.codigo}
          </p>
          <p>No se puede deshacer.</p>
          {/* Cancelar va primero para que reciba el foco y Enter no borre */}
          <button type="button" className="btn" onClick={() => confirmacion.current.close()}>
            Cancelar
          </button>
          <button
            type="button"
            className="enlace peligro"
            onClick={() => {
              confirmacion.current.close();
              onEliminar();
            }}
          >
            Sí, eliminar
          </button>
        </dialog>
      )}
    </main>
  );
};

export default FormularioCliente;
