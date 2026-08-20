import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet-draw";
import "leaflet-draw/dist/leaflet.draw.css";

// Ativa o controle de desenho de polígono do leaflet-draw e desenha as zonas
// já cadastradas. Usa a lib "crua" (não react-leaflet-draw) pelo mesmo motivo
// do HeatmapLayer: compatibilidade mais previsível com react-leaflet v4 + React 18.
//
// Props:
//   ativo         -> mostra/esconde o controle de desenho
//   zonas         -> lista de zonas já cadastradas (para desenhar no mapa)
//   metricasPorZona(zona) -> função que retorna { total, taxaConversao } para o popup
//   onZonaDesenhada(coordenadas) -> chamado quando o usuário fecha um polígono novo
//   onClicarZona(zona) -> chamado ao clicar numa zona já existente
export default function ZonasDesenho({ ativo, zonas, metricasPorZona, onZonaDesenhada, onClicarZona }) {
  const map = useMap();
  const desenhadosRef = useRef(null); // FeatureGroup das zonas já salvas (redesenhado a cada render de `zonas`)
  const drawControlRef = useRef(null);

  // Controle de desenho — liga/desliga conforme `ativo`
  useEffect(() => {
    if (!ativo) {
      if (drawControlRef.current) {
        map.removeControl(drawControlRef.current);
        drawControlRef.current = null;
      }
      return;
    }

    const featureGroupTemp = new L.FeatureGroup();
    map.addLayer(featureGroupTemp);

    const control = new L.Control.Draw({
      position: "topright",
      draw: {
        polygon: { shapeOptions: { color: "#4F7DFF", weight: 2 } },
        rectangle: false,
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
      },
      edit: false,
    });
    map.addControl(control);
    drawControlRef.current = control;

    function aoCriar(e) {
      const coordenadas = e.layer.getLatLngs()[0].map((p) => [p.lat, p.lng]);
      map.removeLayer(e.layer); // não deixa o rascunho solto; a zona salva é renderizada no outro efeito
      onZonaDesenhada?.(coordenadas);
    }
    map.on(L.Draw.Event.CREATED, aoCriar);

    return () => {
      map.off(L.Draw.Event.CREATED, aoCriar);
      map.removeControl(control);
      map.removeLayer(featureGroupTemp);
      drawControlRef.current = null;
    };
  }, [ativo, map, onZonaDesenhada]);

  // Renderização das zonas já cadastradas (redesenha quando `zonas` muda)
  useEffect(() => {
    if (desenhadosRef.current) {
      map.removeLayer(desenhadosRef.current);
    }
    const grupo = new L.FeatureGroup();

    zonas.forEach((zona) => {
      if (!zona.coordenadas || zona.coordenadas.length < 3) return;
      const m = metricasPorZona ? metricasPorZona(zona) : null;

      const layer = L.polygon(zona.coordenadas, {
        color: zona.cor,
        fillColor: zona.cor,
        fillOpacity: 0.12,
        weight: 2,
      });

      layer.bindTooltip(zona.nome, { permanent: false, direction: "center", sticky: true, className: "zona-tooltip" });

      if (m) {
        layer.bindPopup(
          `<strong>${zona.nome}</strong><br/>${m.total} clientes · conversão ${m.taxaConversao}%`
        );
      }

      layer.on("click", () => onClicarZona?.(zona));
      grupo.addLayer(layer);
    });

    grupo.addTo(map);
    desenhadosRef.current = grupo;

    return () => {
      if (desenhadosRef.current) {
        map.removeLayer(desenhadosRef.current);
        desenhadosRef.current = null;
      }
    };
  }, [zonas, map, metricasPorZona, onClicarZona]);

  return null;
}
