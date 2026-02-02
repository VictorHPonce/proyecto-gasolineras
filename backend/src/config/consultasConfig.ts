// Local type definitions to avoid missing-module errors
type ConsultaParam = {
    name: string;
    label: string;
    type: "select" | "number" | string;
    options?: string[];
};

type ConsultaConfig = {
    id: string;
    label: string;
    params: ConsultaParam[];
    spMap: (p: Record<string, string | number>) => Record<string, unknown>;
};


export const consultasConfig: ConsultaConfig[] = [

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
            orden: "max",
            limite: 1
        })
    },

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

    {
        id: "mas_barata_por_comunidad",
        label: "Estación más barata por comunidad",
        params: [
            { name: "combustible", label: "Combustible", type: "select", options: ["Gasolina 95 E5", "Gasóleo A"] },
            { name: "comunidad", label: "Comunidad Autónoma", type: "select", options: ["Andalucía", "Cataluña", "Madrid", "Valencia"] }
        ],
        spMap: (p: Record<string, string | number>) => ({
            tipo_estacion: p.tipo_estacion as string | null,
            tipo_combustible: p.combustible as string | null,
            provincia: p.provincia as string | null,
            comunidad: p.comunidad as string | null,
            distancia_max_km: Number(p.distancia) || null,
            orden: "min",
            limite: 1
        })

    },

    {
        id: "gasoleo_cercano",
        label: "Gasóleo A más barato cerca de ciudad",
        params: [
            { name: "provincia", label: "Provincia o ciudad", type: "select", options: ["Madrid", "Barcelona", "Valencia", "Sevilla"] },
            { name: "distancia", label: "Distancia máxima (km)", type: "number" },
            { name: "combustible", label: "Combustible", type: "select", options: ["Gasóleo A"] }
        ],
        spMap: (p: Record<string, string | number>) => ({
            tipo_estacion: p.tipo_estacion as string | null,
            tipo_combustible: p.combustible as string | null,
            provincia: p.provincia as string | null,
            comunidad: p.comunidad as string | null,
            distancia_max_km: Number(p.distancia) || null,
            orden: "min",
            limite: 1
        })

    },

    {
        id: "maritima_mas_cara",
        label: "Estación marítima más cara",
        params: [
            { name: "combustible", label: "Combustible", type: "select", options: ["Gasolina 95 E5", "Gasóleo A"] }
        ],
        spMap: (p: Record<string, string | number>) => ({
            tipo_estacion: p.tipo_estacion as string | null,
            tipo_combustible: p.combustible as string | null,
            provincia: p.provincia as string | null,
            comunidad: p.comunidad as string | null,
            distancia_max_km: Number(p.distancia) || null,
            orden: "min",
            limite: 1
        })

    }
];
