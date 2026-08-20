import L from "leaflet";

// Cria um pin SVG (formato gota) preenchido com a cor da etapa.
// Substitui as bolinhas (CircleMarker) por marcadores reais.
export function criarPinIcon(cor, selecionado = false) {
  const escala = selecionado ? 1.18 : 1;
  const w = 30 * escala;
  const h = 42 * escala;

  const svg = `
    <svg width="${w}" height="${h}" viewBox="0 0 30 42" xmlns="http://www.w3.org/2000/svg">
      <path d="M15 0C6.7 0 0 6.7 0 15c0 10.5 15 27 15 27s15-16.5 15-27C30 6.7 23.3 0 15 0z"
            fill="${cor}" stroke="#0B1120" stroke-width="1.5"/>
      <circle cx="15" cy="15" r="6" fill="#0B1120" fill-opacity="0.28"/>
      <circle cx="15" cy="15" r="4.5" fill="#fff" fill-opacity="0.92"/>
    </svg>`;

  return L.divIcon({
    html: svg,
    className: "pin-marker",
    iconSize: [w, h],
    iconAnchor: [w / 2, h], // ponta do pin encosta na coordenada
    popupAnchor: [0, -h + 6],
  });
}
