// =========================================
// SERVIÇO DE ZONAS GEOGRÁFICAS
// Zonas territoriais (ex: Centro, Zona Norte) e
// zonas de atuação (ex: segmento "Clínicas").
// Mesmo padrão de persistência do clienteService (db local).
// =========================================

import * as turf from "@turf/turf";
import { db } from "./storage";
import { ETAPAS } from "./clienteService";

export const TIPOS_ZONA = {
  TERRITORIAL: "territorial",
  ATUACAO: "atuacao",
};

export const PALETA_ZONA = [
  "#4F7DFF", "#10D9A0", "#F5B544", "#EC4899", "#8B5CF6", "#14B8A6", "#FB6B6B",
];

// ── CRUD básico (mesmo padrão de clienteService.js) ──

export function buscarZonas() {
  return db.get("zonas");
}

export function cadastrarZona({ nome, tipo, segmento_alvo, coordenadas }) {
  const zonas = db.get("zonas");
  const cor = PALETA_ZONA[zonas.length % PALETA_ZONA.length];
  const nova = {
    id: db.nextId("zonas"),
    nome,
    tipo, // "territorial" | "atuacao"
    segmento_alvo: tipo === TIPOS_ZONA.ATUACAO ? segmento_alvo : null,
    coordenadas, // array de [lat, lng]
    cor,
    created_at: new Date().toISOString().slice(0, 10),
  };
  db.set("zonas", [...zonas, nova]);
  return nova;
}

export function atualizarZona(zonaId, campos) {
  db.set("zonas", db.get("zonas").map((z) => (z.id === zonaId ? { ...z, ...campos } : z)));
}

export function excluirZona(zonaId) {
  db.set("zonas", db.get("zonas").filter((z) => z.id !== zonaId));
}

// ── Análise geoespacial (Turf.js) ──

// Fecha o polígono (primeiro ponto = último ponto) e converte [lat,lng] -> [lng,lat] (padrão GeoJSON)
function paraPoligonoTurf(coordenadas) {
  const anel = coordenadas.map(([lat, lng]) => [lng, lat]);
  anel.push(anel[0]);
  return turf.polygon([anel]);
}

// Retorna os clientes cujo ponto cai dentro do polígono da zona
export function clientesNaZona(clientes, zona) {
  if (!zona.coordenadas || zona.coordenadas.length < 3) return [];
  const poligono = paraPoligonoTurf(zona.coordenadas);
  return clientes.filter((c) => {
    if (c.lat == null || c.lng == null) return false;
    return turf.booleanPointInPolygon(turf.point([c.lng, c.lat]), poligono);
  });
}

// Métricas agregadas de uma zona: total, distribuição por etapa e taxa de conversão.
// É essa função que transforma "desenho no mapa" em informação de apoio à decisão.
export function metricasZona(clientes, zona) {
  const dentro = clientesNaZona(clientes, zona);
  const porEtapa = {};
  ETAPAS.forEach((e) => (porEtapa[e] = 0));
  dentro.forEach((c) => {
    if (porEtapa[c.etapa] != null) porEtapa[c.etapa]++;
  });
  const taxaConversao = dentro.length ? Math.round((porEtapa["Ganhou"] / dentro.length) * 100) : 0;
  const valorTotal = dentro.reduce((soma, c) => soma + (Number(c.valor) || 0), 0);

  return { total: dentro.length, porEtapa, taxaConversao, valorTotal, clientes: dentro };
}

// Sugere automaticamente uma zona de atuação: calcula o envelope convexo (convex hull)
// dos clientes de um segmento, poupando o usuário de desenhar manualmente.
// Retorna coordenadas prontas para cadastrarZona(), ou null se não houver pontos suficientes.
export function sugerirZonaPorSegmento(clientes, segmento) {
  const alvo = clientes.filter((c) => c.segmento === segmento && c.lat != null && c.lng != null);
  if (alvo.length < 3) return null;

  const pontos = turf.featureCollection(alvo.map((c) => turf.point([c.lng, c.lat])));
  const hull = turf.convex(pontos);
  if (!hull) return null;

  // volta pro formato [lat, lng] usado no resto do sistema (Leaflet)
  return hull.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
}

// Peso de cada etapa para o heatmap — QUENTE pesa mais que FRIO/PERDEU,
// evidenciando onde a carteira está "aquecida" territorialmente, não só onde há mais pontos.
export const PESO_ETAPA_HEATMAP = {
  Quente: 1.0,
  Ganhou: 0.8,
  Morno: 0.6,
  Frio: 0.3,
  Perdeu: 0.1,
};

export function pontosHeatmap(clientes) {
  return clientes
    .filter((c) => c.lat != null && c.lng != null)
    .map((c) => [c.lat, c.lng, PESO_ETAPA_HEATMAP[c.etapa] ?? 0.5]);
}
