const formularioReserva = document.getElementById("formReserva");
const formularioEdicionReserva = document.getElementById("formEditarReserva");
const formularioBusquedaReservas = document.getElementById("formBuscarReservas");
const selectorMesaReserva = document.getElementById("mesaReserva");
const selectorMesaEdicionReserva = document.getElementById("mesaEditarReserva");
let fechaOriginalReservaEnEdicion = "";

function obtenerFechaDeHoy() {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");
    return anio + "-" + mes + "-" + dia;
}

function establecerFechaMinimaDeReserva() {
    formularioReserva.elements.fecha.min = obtenerFechaDeHoy();
}

function obtenerCapacidadSeleccionada(selectorMesa) {
    const opcionSeleccionada = selectorMesa.options[selectorMesa.selectedIndex];
    return Number(opcionSeleccionada.dataset.capacidad);
}

function validarDatosDeReserva(datos, capacidadDeLaMesa, debeValidarFechaPasada) {
    if (datos.nombre_cliente.trim() === "") {
        return "El nombre del cliente es obligatorio.";
    }

    if (datos.telefono_cliente.trim() === "") {
        return "El teléfono es obligatorio.";
    }

    if (!Number.isInteger(datos.cantidad_personas) || datos.cantidad_personas < 1) {
        return "La cantidad de personas debe ser un número entero mayor a cero.";
    }

    if (debeValidarFechaPasada && datos.fecha < obtenerFechaDeHoy()) {
        return "No se permiten reservas en fechas pasadas.";
    }

    if (Number.isFinite(capacidadDeLaMesa) && datos.cantidad_personas > capacidadDeLaMesa) {
        return "La cantidad de personas supera la capacidad de la mesa.";
    }

    return "";
}

establecerFechaMinimaDeReserva();

document.getElementById("botonNuevaReserva").addEventListener("click", function () {
    establecerFechaMinimaDeReserva();
    formularioEdicionReserva.classList.add("oculto");
    formularioReserva.classList.toggle("oculto");
});

document.getElementById("botonCancelarEdicionReserva").addEventListener("click", function () {
    formularioEdicionReserva.classList.add("oculto");
});

formularioBusquedaReservas.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    await cargarReservas();
});

document.getElementById("botonLimpiarBusquedaReservas").addEventListener("click", async function () {
    formularioBusquedaReservas.reset();
    await cargarReservas();
});

formularioReserva.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioReserva);
    datos.cantidad_personas = Number(datos.cantidad_personas);
    datos.mesa_id = Number(datos.mesa_id);

    const capacidadDeLaMesa = obtenerCapacidadSeleccionada(selectorMesaReserva);
    const mensajeDeError = validarDatosDeReserva(datos, capacidadDeLaMesa, true);

    if (mensajeDeError !== "") {
        mostrarNotificacion(mensajeDeError);
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/reservas", {
            method: "POST",
            body: JSON.stringify(datos)
        });
        mostrarNotificacion("Reserva registrada.");
        formularioReserva.reset();
        await cargarReservas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

formularioEdicionReserva.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioEdicionReserva);
    const identificadorReserva = datos.id;
    delete datos.id;
    datos.cantidad_personas = Number(datos.cantidad_personas);
    datos.mesa_id = Number(datos.mesa_id);

    const capacidadDeLaMesa = obtenerCapacidadSeleccionada(selectorMesaEdicionReserva);
    const fechaCambio = datos.fecha !== fechaOriginalReservaEnEdicion;
    const mensajeDeError = validarDatosDeReserva(datos, capacidadDeLaMesa, fechaCambio);

    if (mensajeDeError !== "") {
        mostrarNotificacion(mensajeDeError);
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/reservas/" + identificadorReserva, {
            method: "PUT",
            body: JSON.stringify(datos)
        });
        mostrarNotificacion("Reserva actualizada.");
        formularioEdicionReserva.classList.add("oculto");
        await cargarReservas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

function llenarSelectorDeMesas(selectorMesa, mesas) {
    const valorSeleccionado = selectorMesa.value;
    selectorMesa.innerHTML = "<option value=''>Seleccionar mesa</option>";

    mesas.forEach(function (mesa) {
        const opcionMesa = document.createElement("option");
        opcionMesa.value = mesa.id;
        opcionMesa.dataset.capacidad = mesa.capacidad;
        opcionMesa.textContent = mesa.numero + " (" + mesa.capacidad + " personas)";
        selectorMesa.appendChild(opcionMesa);
    });

    selectorMesa.value = valorSeleccionado;
}

async function cargarOpcionesMesas() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.reservas + "/mesas");
        const mesasEnServicio = resultado.datos.filter(function (mesa) {
            return mesa.estado !== "fuera_servicio";
        });

        llenarSelectorDeMesas(selectorMesaReserva, mesasEnServicio);
        llenarSelectorDeMesas(selectorMesaEdicionReserva, mesasEnServicio);
    } catch (error) {
        mostrarNotificacion("No se pudieron cargar las mesas. " + error.message);
    }
}

function mostrarMensajeEnTablaReservas(mensaje) {
    const tabla = document.getElementById("tablaReservas");
    tabla.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = crearCelda(mensaje);
    celda.colSpan = 6;
    fila.appendChild(celda);
    tabla.appendChild(fila);
}

async function cargarReservas() {
    try {
        const consulta = construirConsulta(obtenerFormulario(formularioBusquedaReservas));
        const resultado = await solicitar(CONFIGURACION.servicios.reservas + "/reservas" + consulta);

        if (resultado.datos.length === 0) {
            mostrarMensajeEnTablaReservas("No se encontraron reservas.");
            return;
        }

        const tabla = document.getElementById("tablaReservas");
        tabla.innerHTML = "";

        resultado.datos.forEach(function (reserva) {
            const fila = document.createElement("tr");
            fila.append(
                crearCelda(reserva.nombre_cliente),
                crearCelda(reserva.fecha),
                crearCelda(reserva.hora),
                crearCelda(reserva.mesa_numero || reserva.mesa_id),
                crearCelda(reserva.estado)
            );

            const acciones = document.createElement("td");
            acciones.appendChild(crearBotonTabla("Editar", "accion-tabla", function () {
                abrirEdicionReserva(reserva);
            }));

            if (reserva.estado === "pendiente") {
                acciones.appendChild(crearBotonTabla("Confirmar", "accion-tabla", async function () {
                    await cambiarEstadoReserva(reserva.id, "confirmada");
                }));
            }

            if (reserva.estado === "confirmada") {
                acciones.appendChild(crearBotonTabla("Finalizar", "accion-tabla", async function () {
                    await cambiarEstadoReserva(reserva.id, "finalizada");
                }));
            }

            if (reserva.estado === "pendiente" || reserva.estado === "confirmada") {
                acciones.appendChild(crearBotonTabla("Cancelar", "accion-tabla", async function () {
                    await cambiarEstadoReserva(reserva.id, "cancelada");
                }));
            }

            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    } catch (error) {
        mostrarMensajeEnTablaReservas("No se pudieron cargar las reservas. " + error.message);
    }
}

async function abrirEdicionReserva(reserva) {
    await cargarOpcionesMesas();

    fechaOriginalReservaEnEdicion = reserva.fecha;
    formularioReserva.classList.add("oculto");
    formularioEdicionReserva.elements.id.value = reserva.id;
    formularioEdicionReserva.elements.nombre_cliente.value = reserva.nombre_cliente;
    formularioEdicionReserva.elements.telefono_cliente.value = reserva.telefono_cliente;
    formularioEdicionReserva.elements.cantidad_personas.value = reserva.cantidad_personas;
    formularioEdicionReserva.elements.fecha.value = reserva.fecha;
    formularioEdicionReserva.elements.hora.value = reserva.hora.substring(0, 5);
    formularioEdicionReserva.elements.mesa_id.value = reserva.mesa_id;
    formularioEdicionReserva.elements.observaciones.value = reserva.observaciones;
    formularioEdicionReserva.classList.remove("oculto");
    formularioEdicionReserva.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function cambiarEstadoReserva(identificadorReserva, estado) {
    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/reservas/" + identificadorReserva, {
            method: "PUT",
            body: JSON.stringify({ estado: estado })
        });
        mostrarNotificacion("Reserva actualizada.");
        await cargarReservas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}
