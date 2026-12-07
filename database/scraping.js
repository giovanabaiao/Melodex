
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const { Readable, Writable } = require("stream");
const { pipeline } = require("stream/promises");

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------

const CONFIG = {
    apiBaseUrl: (process.env.AUDIUS_API_URL || "https://api.audius.co/v1").replace(/\/+$/, ""),
    appName: "Melodex",
    totalObjetivo: Number(process.env.SCRAPING_TOTAL) || 100,
    tamanoPagina: 100,
    maxPaginas: 10,
    ventanaTendencia: process.env.SCRAPING_TIME || "allTime",
    concurrencia: Number(process.env.SCRAPING_CONCURRENCIA) || 5,
    timeoutMs: 15000,
    reintentos: 2,
    tamanoPortada: "480x480",

    rutaJson: path.join(__dirname, "data", "items.json"),
    dirImagenes: path.join(__dirname, "..", "backend", "public", "images"),
    rutaPublicaImagenes: "/images",
    imagenPorDefecto: "sin-portada.svg",
};

// ---------------------------------------------------------------------------
// Control de peticiones (equivalente a p-limit)
// ---------------------------------------------------------------------------

class LimitadorPeticiones 
{
    constructor(concurrencia) 
    {
        if (!Number.isInteger(concurrencia) || concurrencia < 1) 
        {
            throw new Error("La concurrencia debe ser un entero mayor que 0");
        }
        this.concurrencia = concurrencia;
        this.activas = 0;
        this.cola = [];
    }

    ejecutar(tarea) 
    {
        return new Promise((resolve, reject) => 
        {
            this.cola.push({ tarea, resolve, reject });
            this.#siguiente();
        });
    }

    #siguiente() 
    {
        if (this.activas >= this.concurrencia || this.cola.length === 0) 
        {
            return;
        }

        const { tarea, resolve, reject } = this.cola.shift();
        this.activas++;

        Promise.resolve()
            .then(tarea)
            .then(resolve, reject)
            .finally(() => {
                this.activas--;
                this.#siguiente();
            });
    }
}

const limitador = new LimitadorPeticiones(CONFIG.concurrencia);

// ---------------------------------------------------------------------------
// Utilidades de URL (URL encoding)
// ---------------------------------------------------------------------------

function construirUrlApi(ruta, parametros = {}) 
{
    const segmentos = ruta
        .split("/")
        .filter(Boolean)
        .map((segmento) => encodeURIComponent(segmento));

    const url = new URL(CONFIG.apiBaseUrl + "/" + segmentos.join("/"));

    for (const [clave, valor] of Object.entries({ ...parametros, app_name: CONFIG.appName })) 
    {
        if (valor !== undefined && valor !== null) {
            url.searchParams.set(clave, String(valor));
        }
    }

    return url.toString();
}

function codificarUrlExterna(urlTexto) 
{
    try 
    {
        return new URL(encodeURI(decodeURI(urlTexto))).toString();
    } 
    catch 
    {
        return null;
    }
}

// ---------------------------------------------------------------------------
// Descarga (función única y parametrizable)
// ---------------------------------------------------------------------------

function crearColectorMemoria() 
{
    const chunks = [];
    const destino = new Writable({
        write(chunk, _encoding, callback) 
        {
            chunks.push(chunk);
            callback();
        },
    });
    return { destino, obtenerBuffer: () => Buffer.concat(chunks) };
}

async function descargar(url, opciones = {}) 
{
    const {
        tipo = "json",
        destino,
        aceptar,
        reintentos = CONFIG.reintentos,
        timeoutMs = CONFIG.timeoutMs,
    } = opciones;

    if (tipo === "archivo" && !destino) 
    {
        throw new Error("Falta 'destino' para descargar un archivo");
    }

    let ultimoError;

    for (let intento = 0; intento <= reintentos; intento++) 
    {
        try 
        {
            return await limitador.ejecutar(() =>
                descargarUnaVez(url, { tipo, destino, aceptar, timeoutMs })
            );
        } 
        catch (error) 
        {
            ultimoError = error;

            if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) 
            {
                break;
            }

            if (intento < reintentos) 
            {
                await esperar(500 * 2 ** intento);
            }
        }
    }

    throw ultimoError;
}

async function descargarUnaVez(url, { tipo, destino, aceptar, timeoutMs }) 
{
    const respuesta = await fetch(url, 
    {
        headers: { Accept: tipo === "json" ? "application/json" : "*/*" },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "follow",
    });

    if (!respuesta.ok) 
    {
        const error = new Error(`HTTP ${respuesta.status} al descargar ${url}`);
        error.status = respuesta.status;
        throw error;
    }

    if (!respuesta.body) 
    {
        throw new Error(`Respuesta vacía al descargar ${url}`);
    }

    const contentType = (respuesta.headers.get("content-type") || "").toLowerCase();

    if (aceptar && !aceptar.some((prefijo) => contentType.startsWith(prefijo))) 
    {
        await respuesta.body.cancel();
        throw new Error(`Content-Type no válido (${contentType || "desconocido"}) en ${url}`);
    }

    const origen = Readable.fromWeb(respuesta.body);

    if (tipo === "json") 
    {
        const { destino: colector, obtenerBuffer } = crearColectorMemoria();
        await pipeline(origen, colector);
        return JSON.parse(obtenerBuffer().toString("utf8"));
    }

    const rutaFinal = destino + extensionDesdeContentType(contentType, url);
    const rutaTemporal = rutaFinal + ".part";

    try 
    {
        await pipeline(origen, fs.createWriteStream(rutaTemporal));
        await fsp.rename(rutaTemporal, rutaFinal);
    } 
    catch (error) 
    {
        await fsp.rm(rutaTemporal, { force: true });
        throw error;
    }

    return { ruta: rutaFinal, contentType };
}

function extensionDesdeContentType(contentType, url) 
{
    const tipos = 
    {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
        "image/avif": ".avif",
        "image/svg+xml": ".svg",
    };

    const base = contentType.split(";")[0].trim();
    if (tipos[base]) {
        return tipos[base];
    }

    const extension = path.extname(new URL(url).pathname).toLowerCase();
    return /^\.(jpe?g|png|webp|gif|avif)$/.test(extension) ? extension : ".jpg";
}

function esperar(ms) 
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Obtención de canciones en tendencia
// ---------------------------------------------------------------------------

async function obtenerCancionesEnTendencia(total) 
{
    const unicas = new Map();
    let offset = 0;
    let duplicados = 0;

    for (let pagina = 0; pagina < CONFIG.maxPaginas && unicas.size < total; pagina++) 
        {
        const url = construirUrlApi("tracks/trending",
            {
                time: CONFIG.ventanaTendencia,
                limit: CONFIG.tamanoPagina,
                offset,
            });

        console.log(`→ Consultando tendencias (offset=${offset})`);
        const respuesta = await descargar(url, { tipo: "json" });
        const canciones = Array.isArray(respuesta?.data) ? respuesta.data : [];

        if (canciones.length === 0) 
        {
            console.warn("  La API no devolvió más canciones; se detiene la paginación.");
            break;
        }

        for (const cancion of canciones)
        {
            const id = cancion?.id != null ? String(cancion.id) : "";

            if (!id) 
            {
                continue;
            }
            if (unicas.has(id)) 
            {
                duplicados++;
                continue;
            }
            if (unicas.size < total) 
            {
                unicas.set(id, cancion);
            }
        }

        offset += canciones.length;
        console.log(`  ${unicas.size}/${total} canciones únicas (duplicados descartados: ${duplicados})`);
    }

    if (unicas.size < total) 
    {
        console.warn(`Solo se han podido reunir ${unicas.size} canciones únicas.`);
    }

    return [...unicas.values()];
}

// ---------------------------------------------------------------------------
// Normalización
// ---------------------------------------------------------------------------

function textoOpcional(valor) 
{
    if (typeof valor !== "string") 
    {
        return null;
    }
    const limpio = valor.trim();
    return limpio === "" ? null : limpio;
}

function fechaIso(valor) 
{
    if (!valor) 
    {
        return null;
    }
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
}

function obtenerUrlPortada(artwork) 
{
    if (!artwork || typeof artwork !== "object") 
    {
        return null;
    }
    return (
        artwork[CONFIG.tamanoPortada] ||
        artwork["480x480"] ||
        artwork["1000x1000"] ||
        artwork["150x150"] ||
        null
    );
}

function normalizarCancion(cancion) 
{
    return {
        apiId: String(cancion.id),
        title: textoOpcional(cancion.title) ?? "Sin título",
        nombreArtista: textoOpcional(cancion.user?.name) ?? "Artista desconocido",
        imagen: obtenerUrlPortada(cancion.artwork),
        genre: textoOpcional(cancion.genre),
        mood: textoOpcional(cancion.mood),
        duration: Math.max(0, Math.round(Number(cancion.duration) || 0)),
        releaseDate: fechaIso(cancion.release_date ?? cancion.created_at),
        description: textoOpcional(cancion.description),
    };
}

// ---------------------------------------------------------------------------
// Portadas
// ---------------------------------------------------------------------------

function nombreSeguroArchivo(texto) 
{
    return String(texto).replace(/[^a-zA-Z0-9_-]/g, "_");
}

function rutaPublica(nombreArchivo) 
{
    return `${CONFIG.rutaPublicaImagenes}/${encodeURIComponent(nombreArchivo)}`;
}

async function crearImagenPorDefecto() 
{
    const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">' +
        '<rect width="100%" height="100%" fill="#ddd"/>' +
        '<text x="50%" y="50%" font-family="sans-serif" font-size="32" text-anchor="middle" ' +
        'dominant-baseline="middle" fill="#777">Sin portada</text></svg>';

    await fsp.writeFile(path.join(CONFIG.dirImagenes, CONFIG.imagenPorDefecto), svg);
}

async function descargarPortada(item) 
{
    const urlExterna = item.imagen ? codificarUrlExterna(item.imagen) : null;
    const rutaPorDefecto = rutaPublica(CONFIG.imagenPorDefecto);

    if (!urlExterna) {
        item.imagen = rutaPorDefecto;
        return { ok: false, apiId: item.apiId, motivo: "sin URL de portada" };
    }

    try {
        const { ruta } = await descargar(urlExterna, 
            {
            tipo: "archivo",
            destino: path.join(CONFIG.dirImagenes, nombreSeguroArchivo(item.apiId)),
            aceptar: ["image/"],
        });

        item.imagen = rutaPublica(path.basename(ruta));
        return { ok: true, apiId: item.apiId };
    } 
    catch (error) 
    {
        item.imagen = rutaPorDefecto;
        return { ok: false, apiId: item.apiId, motivo: error.message };
    }
}

// ---------------------------------------------------------------------------
// Programa principal
// ---------------------------------------------------------------------------

async function guardarJson(ruta, datos) 
{
    await fsp.mkdir(path.dirname(ruta), { recursive: true });
    const temporal = ruta + ".tmp";
    await fsp.writeFile(temporal, JSON.stringify(datos, null, 2) + "\n", "utf8");
    await fsp.rename(temporal, ruta);
}

async function main() 
{
    const inicio = Date.now();
    console.log(`Melodex · scraping de Audius (${CONFIG.apiBaseUrl})\n`);

    await fsp.mkdir(CONFIG.dirImagenes, { recursive: true });
    await crearImagenPorDefecto();

    const canciones = await obtenerCancionesEnTendencia(CONFIG.totalObjetivo);
    const items = canciones.map(normalizarCancion);

    console.log(`\n Descargando ${items.length} portadas (máx. ${CONFIG.concurrencia} simultáneas)`);
    const resultados = await Promise.allSettled(items.map(descargarPortada));

    const fallos = resultados
        .map((r) => (r.status === "fulfilled" ? r.value : { ok: false, motivo: String(r.reason) }))
        .filter((r) => !r.ok);

    for (const fallo of fallos) {
        console.warn(`   Portada ${fallo.apiId ?? "?"}: ${fallo.motivo}`);
    }

    await guardarJson(CONFIG.rutaJson, items);

    const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
    console.log(
        `\n ${items.length} canciones guardadas en ${path.relative(process.cwd(), CONFIG.rutaJson)}` +
            `\n ${items.length - fallos.length} portadas descargadas en ${path.relative(process.cwd(), CONFIG.dirImagenes)}` +
            (fallos.length ? ` (${fallos.length} con imagen por defecto)` : "") +
            `\n  Tiempo total: ${segundos} s`
    );
}

if (require.main === module) 
{
    main().catch((error) => {
        console.error("\n✗ Error en el scraping: " + error.message);
        process.exitCode = 1;
    });
}

module.exports = 
{
    LimitadorPeticiones,
    descargar,
    construirUrlApi,
    normalizarCancion,
    obtenerCancionesEnTendencia,
};