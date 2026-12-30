const multer = require("multer");

const formatosPermitidos = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};

const upload = multer({
    storage: multer.memoryStorage(),
    preservePath: true,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 32 * 1024,
        parts: 12
    },

    fileFilter: (req, file, callback) => {
        // Rechazamos nombres de archivo inseguros
        const nombre = file.originalname;

        if (
            nombre.includes("..") ||
            /[\\/:*?"<>|\x00-\x1F\x7F]/.test(nombre)
        ) {
            const error = new Error(
                "Nombre de archivo no permitido"
            );
            error.status = 400;
            return callback(error);
        }
        if (!Object.hasOwn(formatosPermitidos, file.mimetype)) {
            const error = new Error(
                "Solo se permiten imágenes JPG, PNG y WebP"
            );
            error.status = 400;
            return callback(error);
        }

        callback(null, true);
    }
}).single("imagen");


function comprobarFormato(file) {
    const buffer = file.buffer;

    switch (file.mimetype) {

        case "image/jpeg":
            return buffer.subarray(0, 3).equals(
                Buffer.from([0xff, 0xd8, 0xff])
            );

        case "image/png":
            return buffer.subarray(0, 8).equals(
                Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
            );

        case "image/webp":
            return buffer.length >= 12 &&
                buffer.toString("ascii", 0, 4) === "RIFF" &&
                buffer.toString("ascii", 8, 12) === "WEBP";

        default:
            return false;
    }
}

function uploadItemImage(req, res, next) {
    upload(req, res, error => {

        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                error.status = 400;
                error.message = "La imagen no puede superar los 5 MB";
            } else if (!error.status) {
                error.status = 400;
                error.message = "Error al recibir la imagen";
            }

            return next(error);
        }

        if (!req.file) {
            return next();
        }

        if (!comprobarFormato(req.file)) {
            const errorFormato = new Error(
                "El contenido del archivo no corresponde a una imagen permitida"
            );
            errorFormato.status = 400;
            return next(errorFormato);
        }

        req.file.extension = formatosPermitidos[req.file.mimetype];

        next();
    });
}

module.exports = uploadItemImage;