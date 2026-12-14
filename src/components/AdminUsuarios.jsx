// Pantalla "Usuarios" del administrador.
// Guarda los datos y habla con el servidor; la lista, el alta y la ficha están en sus propios componentes.
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import FichaUsuario from "./FichaUsuario";
import ListaUsuarios from "./ListaUsuarios";
import NuevoUsuario from "./NuevoUsuario";
import { Aviso, Encabezado, PestanasAdmin } from "./ui";

// Misma normalización que el servidor, para que el aviso cuente bien
const normalZona = (zona) => (zona || "").trim().toUpperCase();

const AdminUsuarios = () => {
  const [usuarios, setUsuarios] = useState(null); // null = cargando
  const [clientes, setClientes] = useState(null); // para avisar cuántos quedan libres
  const [errorCarga, setErrorCarga] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const yo = localStorage.getItem("username");

  // La vista abierta vive en la URL, así "atrás" vuelve a la lista
  const creando = params.has("nuevo");
  const elegido = usuarios?.find((u) => u.user === params.get("usuario"));
  const suyos = elegido?.zona && clientes?.filter((c) => normalZona(c.zona) === normalZona(elegido.zona)).length;

  const cargar = () =>
    api("/listarUsuarios", {})
      .then((d) => {
        setUsuarios(d.usuarios);
        setErrorCarga("");
      })
      .catch((err) => setErrorCarga(err.message));

  useEffect(() => {
    cargar();
    // Solo sirve para el conteo: si falla, la pantalla funciona igual
    api("/buscar", { name: "" })
      .then((d) => setClientes(d.clientes || []))
      .catch(() => {});
  }, []);

  const limpiarAviso = () => setAviso(null);
  const abrir = (vista) => {
    limpiarAviso();
    setParams(vista);
  };
  const cerrar = () => navigate(-1);
  const cancelar = () => {
    cerrar();
    limpiarAviso();
  };

  // Llama al servidor mostrando "enviando" y el error si lo hay. Devuelve true si salió bien.
  const enviar = async (ruta, cuerpo, despues) => {
    setEnviando(true);
    limpiarAviso();
    try {
      await despues(await api(ruta, cuerpo));
      return true;
    } catch (err) {
      setAviso({ mal: true, texto: err.message });
      return false;
    } finally {
      setEnviando(false);
    }
  };

  const crear = (datos) =>
    enviar("/saveUsuario", datos, async () => {
      await cargar();
      cerrar();
      setAviso({ texto: `Usuario ${datos.user} creado.` });
    });

  const cambiarClave = (password) =>
    enviar("/cambiarClave", { user: elegido.user, password }, () => {
      setAviso({ texto: `Contraseña de ${elegido.user} cambiada.` });
    });

  const eliminar = () => {
    const { user, zona } = elegido;
    enviar("/eliminarUsuario", { user }, async ({ liberados }) => {
      // El servidor ya liberó sus clientes: se refleja aquí para que los conteos sigan bien
      setClientes((todos) =>
        todos?.map((c) => (liberados && normalZona(c.zona) === normalZona(zona) ? { ...c, zona: "" } : c)),
      );
      await cargar();
      cerrar();
      setAviso({ texto: `Usuario ${user} eliminado.${liberados ? ` Clientes sin asignar: ${liberados}.` : ""}` });
    });
  };

  return (
    <div className="pantalla ancha">
      <Encabezado titulo={creando ? "Nuevo usuario" : elegido ? "Usuario" : "Usuarios"} sub="Administración" />
      {creando ? (
        <NuevoUsuario enviando={enviando} onEscribir={limpiarAviso} onCrear={crear} onCancelar={cancelar} />
      ) : elegido ? (
        <FichaUsuario
          key={elegido.user}
          usuario={elegido}
          esYo={elegido.user === yo}
          suyos={suyos}
          enviando={enviando}
          onEscribir={limpiarAviso}
          onCambiarClave={cambiarClave}
          onVolver={cancelar}
          onEliminar={eliminar}
        />
      ) : (
        <ListaUsuarios
          usuarios={usuarios}
          error={errorCarga}
          onCrear={() => abrir({ nuevo: 1 })}
          onElegir={(usuario) => abrir({ usuario })}
        />
      )}
      {aviso && (
        <div className="pie">
          <Aviso mal={aviso.mal}>{aviso.texto}</Aviso>
        </div>
      )}
      <PestanasAdmin />
    </div>
  );
};

export default AdminUsuarios;
