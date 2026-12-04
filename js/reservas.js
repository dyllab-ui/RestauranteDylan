const formularioReserva = document.getElementById("formReserva");
document.getElementById("botonNuevaReserva").addEventListener("click", function () {
    formularioReserva.classList.toggle("oculto");
});
formularioReserva.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioReserva);
    datos.cantidad_personas = Number(datos.cantidad_personas);
    datos.mesa_id = Number(datos.mesa_id);
    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/reservas", { method: "POST", body: JSON.stringify(datos) });
        mostrarNotificacion("Reserva registrada.");
        formularioReserva.reset();
        cargarReservas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

async function cargarOpcionesMesas() {
    const selectorMesa = document.getElementById("mesaReserva");
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.reservas + "/mesas");
        selectorMesa.innerHTML = "<option value=''>Seleccionar mesa</option>";
        resultado.datos.filter(function (mesa) {
            return mesa.estado !== "fuera_servicio";
        }).forEach(function (mesa) {
            const opcionMesa = document.createElement("option");
            opcionMesa.value = mesa.id;
            opcionMesa.textContent = mesa.numero + " (" + mesa.capacidad + " personas)";
            selectorMesa.appendChild(opcionMesa);
        });
    } catch (error) {
        mostrarNotificacion("No se pudieron cargar las mesas. Inicia ms-reservas.");
    }
}

async function cargarReservas() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.reservas + "/reservas");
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
                editarReserva(reserva);
            }));
            acciones.appendChild(crearBotonTabla("Cancelar", "accion-tabla", async function () {
                await cambiarEstadoReserva(reserva.id, "cancelada");
            }));
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    } catch (error) {
        document.getElementById("tablaReservas").innerHTML = "<tr><td colspan='6'>Servicio no disponible. Inicia ms-reservas.</td></tr>";
    }
}


async function editarReserva(reserva) {
    const nombre = window.prompt("Nombre del cliente:", reserva.nombre_cliente);
    if (nombre === null) {
        return;
    }

    const telefono = window.prompt("Teléfono:", reserva.telefono_cliente);
    if (telefono === null) {
        return;
    }

    const cantidadIngresada = window.prompt("Cantidad de personas:", reserva.cantidad_personas);
    if (cantidadIngresada === null) {
        return;
    }
    const cantidad = Number(cantidadIngresada);
    const fecha = window.prompt("Fecha (AAAA-MM-DD):", reserva.fecha);
    if (fecha === null) {
        return;
    }

    const hora = window.prompt("Hora (HH:MM):", reserva.hora.substring(0, 5));
    if (hora === null) {
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/reservas/" + reserva.id, {
            method: "PUT",
            body: JSON.stringify({
                nombre_cliente: nombre,
                telefono_cliente: telefono,
                cantidad_personas: cantidad,
                fecha: fecha,
                hora: hora,
                mesa_id: reserva.mesa_id
            })
        });
        mostrarNotificacion("Reserva actualizada.");
        await cargarReservas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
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
