// Buscador de clientes para una visita. También permite escribir un nombre que no está en la lista.
import { useState } from "react";
import { api } from "../api";
import { iniciales } from "../formato";
import { Esqueleto, Icono, Vacio } from "./ui";

const BuscarCliente = ({ onElegir, onVolver }) => {
  const [texto, setTexto] = useState("");
  const [clientes, setClientes] = useState(null); // null = todavía no se ha buscado
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");

  const buscar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setBuscando(true);
    setError("");
    try {
      const data = await api("/buscar", { name: texto.trim(), zona: localStorage.getItem("zona") });
      setClientes(data.clientes || []);
    } catch (err) {
      setClientes(null);
      setError(err.message);
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className="pantalla">
      <header className="cabecera corta">
        <form className="barra" onSubmit={buscar} role="search">
          <button type="button" className="redondo" aria-label="Volver" onClick={onVolver}>
            <Icono n="back" />
          </button>
          <div className="campo busca">
            <Icono n="search" />
            <input
              type="search"
              enterKeyHint="search"
              autoFocus
              aria-label="Nombre del cliente"
              placeholder="Nombre del cliente"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setClientes(null);
              }}
            />
          </div>
        </form>
      </header>
      <main className="hoja">
        {error && (
          <p className="aviso mal" role="alert">
            {error}
          </p>
        )}
        {buscando && <Esqueleto />}
        {!buscando && !clientes && !error && (
          <Vacio icono="search" titulo="Busca tu cliente">
            Escribe el nombre y pulsa Buscar en el teclado.
          </Vacio>
        )}
        {!buscando && clientes && (
          <>
            <p className="cuenta">{clientes.length === 1 ? "1 resultado" : `${clientes.length} resultados`}</p>
            {clientes.map((c) => (
              <button type="button" className="item" key={c.codigo} onClick={() => onElegir(c)}>
                <b className="ini">{iniciales(c.nombre)}</b>
                <span className="tx">
                  {c.nombre}
                  <small>Código {c.codigo}</small>
                </span>
                <Icono n="next" />
              </button>
            ))}
          </>
        )}
        {texto.trim() && !buscando && (
          <button type="button" className="manual" onClick={() => onElegir({ nombre: texto.trim(), codigo: "" })}>
            Usar “{texto.trim()}” como nombre escrito a mano
          </button>
        )}
      </main>
    </div>
  );
};

export default BuscarCliente;
