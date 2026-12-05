async function iniciarServidor() {
    try {
        const config = require("./src/config");
        const app = require("./src/app");
        const conectarMongoDB = require("./src/config/database");

        await conectarMongoDB();

        app.listen(config.port, () => {
            console.log("Melodex disponible en http://localhost:" + config.port);
        });

    } catch (error) {
        console.error("Error al iniciar el servidor: " + error.message);
        process.exit(1);
    }
}

iniciarServidor();