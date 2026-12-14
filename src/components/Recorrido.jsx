// Plano abstracto con la ruta de una jornada. Es decorativo: no muestra datos ni lugares reales.
const RUTA = "M30 200H90V140H210V80H330";
const PARADAS = [
  [30, 200],
  [150, 140],
  [210, 80],
];
// Las calles salen del viewBox a propósito (.marca las recorta) y así cubren cualquier tamaño
const CALLES = Array.from({ length: 41 }, (_, i) => `M${-1170 + i * 60} -900V1200M-900 ${-1180 + i * 60}H1300`).join(
  "",
);

const Recorrido = () => (
  <svg className="recorrido" viewBox="0 0 360 230" fill="none" aria-hidden="true">
    <path className="calles" d={`${CALLES}M-700 760L900 -440`} />
    <mask id="trazo" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="230">
      <path className="trazo" d={RUTA} pathLength="1" />
    </mask>
    <path className="ruta" d={RUTA} mask="url(#trazo)" />
    {PARADAS.map(([x, y], i) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="parada" style={{ animationDelay: `${0.25 + i * 0.4}s` }}>
          <circle r="11" />
          <path d="m-5 0 3.5 3.5L5 -4" />
        </g>
      </g>
    ))}
    <g transform="translate(330 80)">
      <ellipse className="onda" rx="18" ry="6" />
      <g transform="translate(-24 -42) scale(2)">
        <path className="destino" d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z" />
        <circle className="centro" cx="12" cy="9.5" r="2.5" />
      </g>
    </g>
  </svg>
);

export default Recorrido;
