import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";
import { pontosHeatmap } from "../services/zonaService";

// Camada de calor ponderada por etapa (Quente pesa mais que Frio/Perdeu).
// Segue o mesmo padrão imperativo do ControladorMapa: acessa o mapa via useMap()
// e gerencia a camada Leaflet fora do ciclo declarativo do react-leaflet,
// pois leaflet.heat não tem um wrapper oficial para react-leaflet v4.
export default function HeatmapLayer({ clientes, ativo }) {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!ativo) {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
      return;
    }

    const pontos = pontosHeatmap(clientes);
    layerRef.current = L.heatLayer(pontos, { radius: 32, blur: 22, maxZoom: 15, max: 1.0 });
    layerRef.current.addTo(map);

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [ativo, clientes, map]);

  return null;
}
