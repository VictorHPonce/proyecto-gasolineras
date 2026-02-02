import { Pool } from 'pg';
import { MongoClient } from 'mongodb';
import { Client } from '@elastic/elasticsearch';
import * as dotenv from 'dotenv';
dotenv.config();

// 1. CONFIGURACIÓN
const PG_CONFIG = {
    user: process.env.PGUSER || 'postgres',
    host: 'localhost',
    database: process.env.PGDATABASE || 'universaldb',
    password: process.env.PGPASSWORD || 'postgres',
    port: parseInt(process.env.PGPORT || '5432'),
};

const MONGO_URI = 'mongodb://localhost:27017';

// CAMBIO: Usamos localhost porque lo levantamos con Docker (sin usuario/pass)
const ELASTIC_URI = 'http://localhost:9200';
// const ELASTIC_AUTH = ... (No hace falta con xpack.security.enabled=false)

async function runETL() {
    console.log(' Iniciando proceso ETL...');

    // 2. CONEXIONES
    const pgPool = new Pool(PG_CONFIG);
    const mongoClient = new MongoClient(MONGO_URI);
    const elasticClient = new Client({ node: ELASTIC_URI }); // Sin Auth

    try {
        // --- Test de Conexión Postgres (Integrado aquí para evitar el error del return) ---
        const res = await pgPool.query('SELECT NOW()');
        console.log(' Conexión a Postgres establecida:', res.rows[0].now);

        await mongoClient.connect();
        const mongoDb = mongoClient.db('gasolineras_nosql');
        const mongoCollection = mongoDb.collection('estaciones');
        console.log(' Conexión a MongoDB establecida');

        const health = await elasticClient.cluster.health();
        console.log(` Conexión a Elasticsearch establecida (Status: ${health.status})`);


        // 3. EXTRACT (Sacar de SQL la información base)
        console.log(' Leyendo Estaciones de PostgreSQL...');

        // Query Completa con Precios y Categorías
        const queryEstaciones = `
            SELECT 
                e.id_estacion, e.direccion, e.codigo_postal, e.latitud, e.longitud, e.horario,
                o.nombre as operadora,
                l.nombre as localidad, m.nombre as municipio, p.nombre as provincia,
                te.nombre as tipo,
                cat.nombre as categoria
            FROM estacion e
            JOIN operadora o ON e.id_operadora = o.id_operadora
            JOIN localidad l ON e.id_localidad = l.id_localidad
            JOIN municipio m ON l.id_municipio = m.id_municipio
            JOIN provincia p ON m.id_provincia = p.id_provincia
            JOIN tipo_estacion te ON e.id_tipo_estacion = te.id_tipo_estacion
            LEFT JOIN categoria_estacion cat ON e.id_categoria = cat.id_categoria
            WHERE e.latitud IS NOT NULL
        `;

        const { rows: estaciones } = await pgPool.query(queryEstaciones);
        console.log(` Procesando ${estaciones.length} estaciones...`);

        const documentosParaInsertar = [];

        // 4. TRANSFORM (Bucle para montar el JSON completo)
        for (const row of estaciones) {

            // --- SUB-CONSULTA: Obtener precios ---
            const queryPrecios = `
                SELECT c.nombre as combustible, ph.precio, ph.fecha_actualizacion
                FROM precio_historico ph
                JOIN carburante c ON ph.id_carburante = c.id_carburante
                WHERE ph.id_estacion = $1
                ORDER BY ph.fecha_actualizacion DESC
                LIMIT 10 
            `;
            const { rows: precios } = await pgPool.query(queryPrecios, [row.id_estacion]);

            const listaPrecios = precios.map(p => ({
                combustible: p.combustible,
                precio: parseFloat(p.precio),
                fecha: p.fecha_actualizacion
            }));

            // --- CONSTRUCCIÓN DEL DOCUMENTO NOSQL ---
            const documentoNoSQL = {
                sql_id: row.id_estacion,
                rotulo: row.operadora,
                direccion: row.direccion,
                horario: row.horario,
                tipo: row.tipo,
                categoria: row.categoria,
                ubicacion: {
                    provincia: row.provincia,
                    municipio: row.municipio,
                    localidad: row.localidad,
                    cp: row.codigo_postal,
                    // GeoJSON
                    coordenadas: {
                        type: "Point",
                        coordinates: [parseFloat(row.longitud), parseFloat(row.latitud)]
                    }
                },
                precios: listaPrecios
            };

            documentosParaInsertar.push(documentoNoSQL);

            if (documentosParaInsertar.length % 1000 === 0) {
                console.log(`... preparados ${documentosParaInsertar.length} documentos`);
            }
        }

        // 5. LOAD (Cargar en MongoDB)
        if (documentosParaInsertar.length > 0) {
            console.log(' Insertando en MongoDB...');
            await mongoCollection.deleteMany({});
            await mongoCollection.insertMany(documentosParaInsertar);

            console.log(' Creando índice geoespacial en Mongo...');
            await mongoCollection.createIndex({ "ubicacion.coordenadas": "2dsphere" });
        }

        // 6. LOAD (Cargar en Elasticsearch con Lotes y Logs de Error)
        if (documentosParaInsertar.length > 0) {
            console.log(' Indexando en Elasticsearch...');

            const indexName = 'gasolineras';
            const indexExists = await elasticClient.indices.exists({ index: indexName });

            if (indexExists) {
                await elasticClient.indices.delete({ index: indexName });
            }

            // Crear índice con Mapping
            await elasticClient.indices.create({
                index: indexName,
                mappings: {
                    properties: {
                        "ubicacion.coordenadas": { type: "geo_point" },
                        "rotulo": { type: "text", analyzer: "spanish" },
                        "precios.precio": { type: "float" }
                    }
                }
            });

            // --- PROCESAMIENTO POR LOTES (BATCHING) ---
            // Enviamos de 500 en 500 para no saturar y detectar errores
            const BATCH_SIZE = 500;

            for (let i = 0; i < documentosParaInsertar.length; i += BATCH_SIZE) {
                const chunk = documentosParaInsertar.slice(i, i + BATCH_SIZE);

                const operations = chunk.flatMap(doc => {
                    // TRUCO DE MENTOR:
                    // Usamos desestructuración para separar el "_id" del resto de datos.
                    // docLimpio se queda con todo MENOS el _id.
                    const { _id, ...docLimpio } = doc as any;

                    return [
                        { index: { _index: indexName } },
                        docLimpio
                    ];
                });

                const bulkResponse = await elasticClient.bulk({ refresh: true, operations });

                if (bulkResponse.errors) {
                    console.error(` Error en el lote ${i} - ${i + BATCH_SIZE}`);

                    // BUSCAR EL ERROR ESPECÍFICO
                    const erroredDocuments = bulkResponse.items.filter((item: any) => item.index && item.index.error);
                    if (erroredDocuments.length > 0) {
                        console.error(' Razón del fallo (Primer error encontrado):', JSON.stringify(erroredDocuments[0].index?.error, null, 2));
                    }
                } else {
                    process.stdout.write('.'); // Un puntito por cada lote exitoso
                }
            }
            console.log(`\n Proceso finalizado.`);
        }

    } catch (error) {
        console.error(' Error CRÍTICO durante el ETL:', error);
    } finally {
        await pgPool.end();
        await mongoClient.close();
    }
}

// Ejecutar
runETL();