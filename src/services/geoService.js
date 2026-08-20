// =========================================
// SERVIÇO GEO — ViaCEP + Nominatim
// =========================================

export async function buscarDadosPorCep(cep) {
  try {
    const limpo = cep.replace(/\D/g, "").trim();
    if (limpo.length !== 8) return null;

    const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
    if (!resp.ok) return null;

    const data = await resp.json();
    if (data.erro) return null;

    const endereco = [data.logradouro, data.bairro, data.localidade, data.uf, "Brasil"]
      .filter(Boolean)
      .join(", ");

    return {
      cep: limpo,
      endereco,
      logradouro: data.logradouro || "",
      bairro: data.bairro || "",
      cidade: data.localidade || "",
      uf: data.uf || "",
    };
  } catch {
    return null;
  }
}

// -----------------------------------------
// GEOCODIFICAÇÃO
// Ordem importa: o Nominatim geocodifica bem RUA no Brasil, mas
// a busca por postalcode costuma cair no centroide da cidade.
// Por isso tentamos:
//   1) estruturada por rua + cidade + uf  (mais preciso)
//   2) textual "rua, bairro, cidade, uf"
//   3) por CEP (postalcode)
//   4) fallback explícito: centro da cidade (marcado como impreciso)
// Resultados de nível "cidade/município/estado" são rejeitados nas
// etapas 1-3 (só servem como fallback consciente na etapa 4).
// -----------------------------------------

const NOMINATIM = "https://nominatim.openstreetmap.org/search";

// tipos que representam apenas a cidade/região (não a rua) — imprecisos
const TIPOS_IMPRECISOS = new Set([
  "city", "administrative", "municipality", "town", "village",
  "state", "county", "region", "suburb", "city_district",
]);

async function nominatim(params, { aceitarImpreciso = false } = {}) {
  const url = `${NOMINATIM}?format=jsonv2&limit=1&countrycodes=br&addressdetails=1&${params}`;
  const resp = await fetch(url, { headers: { "Accept-Language": "pt-BR" } });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (!data.length) return null;

  const r = data[0];
  // rejeita resultado que é só a cidade/estado quando queremos a rua
  if (!aceitarImpreciso && TIPOS_IMPRECISOS.has(r.addresstype)) return null;

  return {
    coords: [parseFloat(r.lat), parseFloat(r.lon)],
    preciso: !TIPOS_IMPRECISOS.has(r.addresstype),
    tipo: r.addresstype,
  };
}

// Retorna { lat, lng, preciso } — 'preciso: false' significa que caiu no centro da cidade
export async function buscarCoordenadas({ cep, logradouro, bairro, cidade, uf, endereco } = {}) {
  const q = (s) => encodeURIComponent(s);

  try {
    // 1) estruturada: rua + cidade + uf (melhor caso)
    if (logradouro && cidade) {
      const rua = bairro ? `${logradouro}, ${bairro}` : logradouro;
      const r = await nominatim(`street=${q(rua)}&city=${q(cidade)}&state=${q(uf || "")}`);
      if (r) return { lat: r.coords[0], lng: r.coords[1], preciso: true };
    }

    // 2) textual do endereço completo
    if (endereco) {
      const r = await nominatim(`q=${q(endereco)}`);
      if (r) return { lat: r.coords[0], lng: r.coords[1], preciso: true };
    }

    // 3) por CEP (postalcode) — pode ser preciso ou não
    if (cep) {
      const r = await nominatim(`postalcode=${q(cep)}&country=Brazil`, { aceitarImpreciso: true });
      if (r && r.preciso) return { lat: r.coords[0], lng: r.coords[1], preciso: true };
    }

    // 4) fallback consciente: centro da cidade (marcado como impreciso)
    if (cidade && uf) {
      const r = await nominatim(`city=${q(cidade)}&state=${q(uf)}`, { aceitarImpreciso: true });
      if (r) return { lat: r.coords[0], lng: r.coords[1], preciso: false };
    }

    return { lat: null, lng: null, preciso: false };
  } catch {
    return { lat: null, lng: null, preciso: false };
  }
}

// Máximo de paradas numa rota (regra de negócio do sistema)
export const MAX_PARADAS_ROTA = 6;

// Monta o "termo de destino" de um cliente para o Google Maps.
// Preferimos NOME + ENDEREÇO: assim o Google resolve pelo cadastro do
// estabelecimento (Google Meu Negócio) e leva à porta da loja, não ao
// meio da rua. A coordenada fica como reserva, só se não houver texto.
export function termoDestinoCliente(cliente) {
  const partes = [cliente.nome, cliente.endereco, cliente.cidade, cliente.uf, cliente.cep].filter(Boolean);
  if (partes.length) return partes.join(", ");
  if (cliente.lat != null && cliente.lng != null) return `${cliente.lat},${cliente.lng}`;
  return null;
}

// Link do Google Maps para IR a um único cliente.
// Usa o nome+endereço (busca a loja no Google); cai na coordenada se preciso.
export function gerarLinkGoogleMaps(cliente) {
  const termo = termoDestinoCliente(cliente);
  if (!termo) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(termo)}`;
}

// Link de ROTA passando por vários clientes (até MAX_PARADAS_ROTA).
// origem = primeiro selecionado (ou localização atual do vendedor, se omitida),
// destino = último, e o meio vira 'waypoints'.
// Cada ponto usa nome+endereço para chegar na loja real do Google.
export function gerarRotaGoogleMaps(clientes, { partirDaLocalizacaoAtual = true } = {}) {
  const termos = clientes.map(termoDestinoCliente).filter(Boolean);
  if (termos.length === 0) return null;

  const params = new URLSearchParams({ api: "1", travelmode: "driving" });

  if (termos.length === 1) {
    // uma parada só: é só um "ir para o local"
    params.set("destination", termos[0]);
  } else {
    const destino = termos[termos.length - 1];
    const intermediarios = termos.slice(0, -1); // origem + waypoints

    if (partirDaLocalizacaoAtual) {
      // não define origem → Google usa a localização atual do vendedor.
      // Todos os pontos anteriores ao destino viram waypoints (na ordem dada).
      params.set("destination", destino);
      params.set("waypoints", intermediarios.join("|"));
    } else {
      // origem = primeiro selecionado; waypoints = os do meio
      params.set("origin", intermediarios[0]);
      params.set("destination", destino);
      const meio = intermediarios.slice(1);
      if (meio.length) params.set("waypoints", meio.join("|"));
    }
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
