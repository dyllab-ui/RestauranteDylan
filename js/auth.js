
const formularioLogin = document.getElementById("formLogin");

formularioLogin.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const datos = obtenerFormulario(formularioLogin);
    const tokenAnterior = localStorage.getItem("tokenRestaurante");

    if (tokenAnterior) {
        await Promise.allSettled(
            Object.values(CONFIGURACION.servicios).map(function (servicio) {
                return solicitar(servicio + "/logout", {
                    method: "POST"
                });
            })
        );

        localStorage.removeItem("tokenRestaurante");
    }

    try {
        const resultado = await solicitar(
            CONFIGURACION.servicios.auth + "/login",
            {
                method: "POST",
                body: JSON.stringify(datos)
            }
        );

        localStorage.setItem("tokenRestaurante", resultado.token);

        document.getElementById("textoSesion").textContent = "Sesión iniciada";

        mostrarNotificacion(
            "Bienvenido, " + resultado.datos.usuario.nombre
        );

    } catch (error) {
        mostrarNotificacion(
            error.message + " Revisa que ms-auth esté iniciado."
        );
    }
});


document.getElementById("botonLogout").addEventListener("click", async function () {
    const token = localStorage.getItem("tokenRestaurante");

    if (!token) {
        document.getElementById("textoSesion").textContent = "Sesión cerrada";
        mostrarNotificacion("No hay una sesión activa.");
        return;
    }

    const servicios = Object.values(CONFIGURACION.servicios);

    const resultados = await Promise.allSettled(
        servicios.map(function (servicio) {
            return solicitar(servicio + "/logout", {
                method: "POST"
            });
        })
    );

    localStorage.removeItem("tokenRestaurante");

    document.getElementById("textoSesion").textContent = "Sesión cerrada";

    const serviciosCerrados = resultados.filter(function (resultado) {
        return resultado.status === "fulfilled";
    }).length;

    if (serviciosCerrados === servicios.length) {
        mostrarNotificacion("Sesión cerrada en todos los servicios.");
    } else {
        mostrarNotificacion(
            "Sesión local cerrada. Algunos servicios no respondieron; el token vencerá en una hora."
        );
    }
});

async function restaurarEstadoDeSesion() {
    const tokenGuardado = localStorage.getItem("tokenRestaurante");
    const textoSesion = document.getElementById("textoSesion");

    if (!tokenGuardado) {
        textoSesion.textContent = "Sesión cerrada";
        return;
    }

    textoSesion.textContent = "Sesión iniciada";

    try {
        await solicitar(CONFIGURACION.servicios.auth + "/validar");
    } catch (error) {
        if (!localStorage.getItem("tokenRestaurante")) {
            textoSesion.textContent = "Sesión cerrada";
        }
    }
}

restaurarEstadoDeSesion();
