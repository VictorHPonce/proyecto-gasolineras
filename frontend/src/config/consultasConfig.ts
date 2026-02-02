import type { ConsultaConfig } from "../types/consulta";

export const consultasConfig: ConsultaConfig[] = [

  // 1) EMPRESA TERRESTRE
  {
    id: "empresa_terrestre",
    label: "Empresa con más estaciones terrestres",
    params: [],
    spMap: () => ({
      tipo_estacion: "terrestre",
      tipo_combustible: null,
      provincia: null,
      comunidad: null,
      distancia_max_km: null,
      orden: "max", // más estaciones = máximo
      limite: 1
    })
  },

  // 2) EMPRESA MARÍTIMA
  {
    id: "empresa_maritima",
    label: "Empresa con más estaciones marítimas",
    params: [],
    spMap: () => ({
      tipo_estacion: "maritima",
      tipo_combustible: null,
      provincia: null,
      comunidad: null,
      distancia_max_km: null,
      orden: "max",
      limite: 1
    })
  },

  // 3) MÁS BARATA POR COMUNIDAD
  {
    id: "mas_barata_por_comunidad",
    label: "Estación más barata por comunidad",
    params: [
      {
        name: "combustible",
        label: "Combustible",
        type: "select",
        options: ["Gasolina 95 E5", "Gasóleo A"]
      },
      {
        name: "comunidad",
        label: "Comunidad Autónoma",
        type: "select",
        options: ["Andalucía", "Cataluña", "Madrid", "Valencia"]
      }
    ],
    spMap: (p) => ({
      tipo_estacion: null,
      tipo_combustible: p.combustible as string,
      provincia: null,
      comunidad: p.comunidad as string,
      distancia_max_km: null,
      orden: "min",
      limite: 1
    })
  },

  // 4) GASÓLEO A CERCA DE CIUDAD
  {
    id: "gasoleo_cercano",
    label: "Gasóleo A más barato cerca de ciudad",
    params: [
      {
        name: "provincia",
        label: "Provincia o ciudad",
        type: "select",
        options: ["Madrid", "Barcelona", "Valencia", "Sevilla"]
      },
      {
        name: "distancia",
        label: "Distancia máxima (km)",
        type: "number"
      },
      {
        name: "combustible",
        label: "Combustible",
        type: "select",
        options: ["Gasóleo A"]
      }
    ],
    spMap: (p) => ({
      tipo_estacion: null,
      tipo_combustible: p.combustible as string,
      provincia: p.provincia as string,
      comunidad: null,
      distancia_max_km: Number(p.distancia),
      orden: "min",
      limite: 1
    })
  },

  // 5) ESTACIÓN MARÍTIMA MÁS CARA
  {
    id: "maritima_mas_cara",
    label: "Estación marítima más cara",
    params: [
      {
        name: "combustible",
        label: "Combustible",
        type: "select",
        options: ["Gasolina 95 E5", "Gasóleo A"]
      }
    ],
    spMap: (p) => ({
      tipo_estacion: "maritima",
      tipo_combustible: p.combustible as string,
      provincia: null,
      comunidad: null,
      distancia_max_km: null,
      orden: "max",
      limite: 1
    })
  }
];
