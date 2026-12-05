const carta = document.getElementById("carta");
const bienvenida = document.getElementById("bienvenida");
const contenidoCarta = document.getElementById("contenidoCarta");
const notificacion = document.getElementById("notificacion");

function mostrarNotificacion(mensaje) {
    notificacion.textContent = mensaje;
    notificacion.classList.add("visible");
    window.setTimeout(function () {
        notificacion.classList.remove("visible");
    }, 3200);
}
function abrirCarta() {
    if (carta.classList.contains("abierta")) {
        return;
    }
    carta.classList.add("abierta");
    bienvenida.classList.add("libro-abierto");
    document.querySelector(".tapa-frente").setAttribute("aria-label", "Carta abierta");
}

function cerrarCarta() {
    carta.classList.remove("abierta");
    bienvenida.classList.remove("libro-abierto");
    document.querySelector(".tapa-frente").setAttribute("aria-label", "Abrir la carta");
}

function mostrarVista(nombreVista) {
    contenidoCarta.scrollTop = 0;
    document.querySelectorAll("[data-vista]").forEach(function (vista) {
        vista.classList.toggle("oculto", vista.dataset.vista !== nombreVista);
    });
    document.querySelectorAll("[data-ventana]").forEach(function (boton) {
        boton.classList.toggle("activa", boton.dataset.ventana === nombreVista);
    });
    cargarDatosDeLaVista(nombreVista);
}

function cargarDatosDeLaVista(nombreVista) {
    if (nombreVista === "mesas") {
        cargarMesas();
    }
    if (nombreVista === "reservas") {
        cargarOpcionesMesas();
        cargarReservas();
    }
    if (nombreVista === "productos") {
        cargarCategoriasProducto();
        cargarProductos();
    }
    if (nombreVista === "pedidos") {
        cargarPedidos();
    }
}

async function solicitar(url, opciones) {
    const token = localStorage.getItem("tokenRestaurante");
    const configuracion = Object.assign({}, opciones || {});
    const cabeceras = Object.assign({}, configuracion.headers || {});

    if (configuracion.body !== undefined && !cabeceras["Content-Type"]) {
        cabeceras["Content-Type"] = "application/json";
    }

    if (token) {
        cabeceras.Authorization = "Bearer " + token;
    }

    configuracion.headers = cabeceras;

    const respuesta = await fetch(url, configuracion);
    let resultado = {};

    try {
        resultado = await respuesta.json();
    } catch (error) {
        throw new Error("El servicio devolvió una respuesta que no es JSON.");
    }

    const esInicioDeSesion = url.endsWith("/login");

    if (respuesta.status === 401 && !esInicioDeSesion) {
        localStorage.removeItem("tokenRestaurante");
        document.getElementById("textoSesion").textContent = "Sesión cerrada";
        throw new Error(
            (resultado.mensaje || "Sesión no válida") +
            ". Inicia sesión de nuevo en la sección Sesión."
        );
    }

    if (!respuesta.ok || resultado.exito === false) {
        const mensajeDelServicio = resultado.mensaje || resultado.message;
        throw new Error(
            mensajeDelServicio ||
            "No se pudo completar la solicitud (código " + respuesta.status + ")."
        );
    }

    return resultado;
}

function crearCelda(texto) {
    const celda = document.createElement("td");
    celda.textContent = texto === null || texto === undefined ? "" : String(texto);
    return celda;
}

function crearBotonTabla(texto, clase, accion) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = clase || "accion-tabla";
    boton.textContent = texto;
    boton.addEventListener("click", accion);
    return boton;
}

function obtenerFormulario(formulario) {
    const datos = new FormData(formulario);
    const resultado = {};
    datos.forEach(function (valor, clave) {
        resultado[clave] = valor;
    });
    return resultado;
}
function construirConsulta(filtros) {
    const parametros = new URLSearchParams();

    Object.keys(filtros).forEach(function (nombreFiltro) {
        const valorFiltro = String(filtros[nombreFiltro]).trim();

        if (valorFiltro !== "") {
            parametros.append(nombreFiltro, valorFiltro);
        }
    });

    const consulta = parametros.toString();

    if (consulta === "") {
        return "";
    }

    return "?" + consulta;
}

const frenteTapa = document.querySelector(".tapa-frente");
frenteTapa.addEventListener("click", abrirCarta);
frenteTapa.addEventListener("keydown", function (evento) {
    if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        abrirCarta();
    }
});
document.getElementById("botonCerrarCarta").addEventListener("click", cerrarCarta);
document.querySelectorAll("[data-cerrar]").forEach(function (boton) {
    boton.addEventListener("click", cerrarCarta);
});
document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
        cerrarCarta();
    }
});
document.querySelectorAll("[data-ventana]").forEach(function (boton) {
    boton.addEventListener("click", function () {
        mostrarVista(boton.dataset.ventana);
    });
});
document.querySelectorAll("[data-abrir]").forEach(function (boton) {
    boton.addEventListener("click", function () {
        mostrarVista(boton.dataset.abrir);
    });
});
