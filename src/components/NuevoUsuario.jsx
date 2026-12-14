// Formulario para crear un usuario. Lo escrito se descarta al salir de la vista.
import { useState } from "react";
import { CampoClave } from "./ui";
import { ROLES } from "./roles";

const VACIO = { user: "", password: "", nombre: "", rol: "vendedor" };

const NuevoUsuario = ({ enviando, onEscribir, onCrear, onCancelar }) => {
  const [datos, setDatos] = useState(VACIO);
  const campo = (nombre) => ({
    value: datos[nombre],
    onChange: (e) => {
      setDatos({ ...datos, [nombre]: e.target.value });
      onEscribir();
    },
  });

  return (
    <main className="hoja">
      <form
        className="edicion"
        onSubmit={(e) => {
          e.preventDefault();
          onCrear({ ...datos, user: datos.user.trim() });
        }}
      >
        <label htmlFor="user">Usuario para entrar</label>
        <input
          id="user"
          className="campo"
          required
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          pattern="\S+"
          title="Sin espacios"
          {...campo("user")}
        />
        <label htmlFor="clave">Contraseña (mínimo 4 caracteres)</label>
        <CampoClave id="clave" autoComplete="new-password" minLength={4} required {...campo("password")} />
        <label htmlFor="nombre">Nombre</label>
        <input id="nombre" className="campo" required autoComplete="off" {...campo("nombre")} />
        <label htmlFor="rol">Rol</label>
        <select id="rol" className="campo" {...campo("rol")}>
          {Object.entries(ROLES).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
        <button className="btn" disabled={enviando}>
          {enviando ? "Creando..." : "Crear usuario"}
        </button>
        <button type="button" className="secundario" disabled={enviando} onClick={onCancelar}>
          Cancelar
        </button>
      </form>
    </main>
  );
};

export default NuevoUsuario;
