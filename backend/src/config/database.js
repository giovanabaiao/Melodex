const mongoose = require("mongoose");
const config = require("./index");

async function conectarMongoDB() {
    await mongoose.connect(config.mongodbUri);
    console.log("Conexión con MongoDB establecida correctamente");
}

module.exports = conectarMongoDB;