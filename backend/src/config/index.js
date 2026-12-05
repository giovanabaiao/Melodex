const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.resolve(__dirname, "../../.env")
});

const variablesObligatorias = [
    "PORT",
    "MONGODB_URI",
    "SESSION_SECRET",
    "ADMIN_EMAIL",
    "ADMIN_PASSWORD",
    "NODE_ENV"
];

for (const variable of variablesObligatorias) {
    if (!process.env[variable] || process.env[variable].trim() === "") {
        throw new Error("Falta la variable de entorno obligatoria: " + variable);
    }
}

const port = Number(process.env.PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT debe ser un número entero entre 1 y 65535");
}

const nodeEnv = process.env.NODE_ENV;

if (nodeEnv !== "development" && nodeEnv !== "production" && nodeEnv !== "test") {
    throw new Error("NODE_ENV debe ser development, production o test");
}

module.exports = {
    port: port,
    mongodbUri: process.env.MONGODB_URI,
    sessionSecret: process.env.SESSION_SECRET,
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    nodeEnv: nodeEnv
};