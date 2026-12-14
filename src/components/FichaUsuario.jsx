// Un usuario: cambiar su contraseña o eliminarlo.
import { useRef, useState } from "react";
import { CampoClave } from "./ui";
import { ROLES } from "./roles";

// suyos: cuántos clientes quedarán sin asignar (undefined si aún no se sabe).
// onCambiarClave devuelve true si el servidor aceptó el cambio.
const FichaUsuario = ({ usuario, esYo, suyos, enviando, onEscribir, onCambiarClave, onVolver, onEliminar }) => {
  const [password, setPassword] = useState("");
  const confirmacion = useRef(null);
  const nombre = usuario.nombre || usuario.user;

  const cambiar = async (e) => {
    e.preventDefault();
    // Si falla, lo escrito se conserva para reintentar
    if (await onCambiarClave(password)) setPassword("");
  };

  return (
    <main className="hoja">
      <form className="edicion" onSubmit={cambiar}>
        <p className="tx">
          {nombre}
          <small>
            Usuario {usuario.user} · {ROLES[usuario.rol] || usuario.rol}
          </small>
        </p>
        <label htmlFor="clave">Contraseña nueva (mínimo 4 caracteres)</label>
        <CampoClave
          id="clave"
          autoComplete="new-password"
          minLength={4}
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            onEscribir();
          }}
        />
        <button className="btn" disabled={enviando}>
          {enviando ? "Enviando..." : "Cambiar contraseña"}
        </button>
        <button type="button" className="secundario" disabled={enviando} onClick={onVolver}>
          Volver
        </button>
        {/* Nadie puede eliminar su propio usuario */}
        {!esYo && (
          <button
            type="button"
            className="enlace peligro"
            disabled={enviando}
            onClick={() => confirmacion.current.showModal()}
          >
            Eliminar usuario
          </button>
        )}
      </form>
      <dialog ref={confirmacion} className="confirmacion" aria-labelledby="pregunta">
        <h2 id="pregunta">¿Seguro que quieres eliminar este usuario?</h2>
        <p>
          <b>{nombre}</b>Usuario {usuario.user}
        </p>
        {usuario.rol === "vendedor" && usuario.zona && (
          <p>
            {typeof suyos === "number"
              ? `Clientes que quedarán sin asignar: ${suyos}.`
              : "Sus clientes quedarán sin asignar."}
          </p>
        )}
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
    </main>
  );
};

export default FichaUsuario;
