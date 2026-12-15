// Lista de clientes del administrador: buscador, filtro por vendedor y tarjetas.
// Solo muestra: los datos y los filtros viven en AdminClientes para no perderse al editar un cliente.
import { fecha, iniciales } from "../formato";
import { SIN_ASIGNAR, sinAsignar } from "../usuarios";
import ImportarClientes from "./ImportarClientes";
import { Esqueleto, Icono, Vacio } from "./ui";

const ListaClientes = ({ ref, clientes, visibles, zonas, busqueda, onBuscar, zona, onZona, error, onAbrir, onClientes, onAviso }) => (
  <main className="hoja" ref={ref}>
    <div className="buscador">
      <div className="campo">
        <Icono n="search" />
        <input
          type="search"
          aria-label="Buscar por nombre o código"
          placeholder="Buscar por nombre o código"
          value={busqueda}
          onChange={(e) => onBuscar(e.target.value)}
        />
      </div>
      <select className="campo" aria-label="Filtrar por vendedor" value={zona} onChange={(e) => onZona(e.target.value)}>
        <option value="">Todos los vendedores</option>
        <option value={SIN_ASIGNAR}>Sin asignar ({(clientes || []).filter((c) => sinAsignar(c, zonas)).length})</option>
        {zonas.map((z) => (
          <option key={z}>{z}</option>
        ))}
      </select>
    </div>
    {error && (
      <p className="aviso mal" role="alert">
        {error}
      </p>
    )}
    {!clientes && !error && <Esqueleto />}
    {/* Sin la lista no se puede comprobar si el código ya existe */}
    {clientes && (
      <div className="resumen">
        <p className="cuenta">{visibles.length === 1 ? "1 cliente" : `${visibles.length} clientes`}</p>
        <button type="button" className="enlace" onClick={() => onAbrir({ nuevo: true, codigo: "" })}>
          <Icono n="plus" /> Agregar cliente
        </button>
        <ImportarClientes zonas={zonas} onClientes={onClientes} onAviso={onAviso} />
      </div>
    )}
    {clientes && visibles.length === 0 && (
      <Vacio icono="search" titulo="Ningún cliente coincide">
        Revisa el nombre, el código o el vendedor elegido.
      </Vacio>
    )}
    <div className="tarjetas">
      {visibles.map((c) => (
        <button type="button" className="item" key={c.codigo} onClick={() => onAbrir(c)}>
          <b className="ini">{iniciales(c.nombre)}</b>
          <span className="tx">
            {c.nombre}
            <small>
              Código {c.codigo} · {sinAsignar(c) ? "Sin asignar" : c.zona}
            </small>
          </span>
          {c.ultimaVisita ? (
            <span className="marcador si">{fecha(c.ultimaVisita)}</span>
          ) : (
            <span className="marcador">No visitado</span>
          )}
        </button>
      ))}
    </div>
  </main>
);

export default ListaClientes;
