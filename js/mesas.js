const formularioMesa = document.getElementById("formMesa");

document.getElementById("botonNuevaMesa").addEventListener("click", function () {
    formularioMesa.classList.toggle("oculto");
});

formularioMesa.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioMesa);
    datos.capacidad = Number(datos.capacidad);

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/mesas", {
            method: "POST",
            body: JSON.stringify(datos)
        });
        mostrarNotificacion("Mesa registrada correctamente.");
        formularioMesa.reset();
        await cargarMesas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

async function cargarMesas() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.reservas + "/mesas");
        const tabla = document.getElementById("tablaMesas");
        tabla.innerHTML = "";

        resultado.datos.forEach(function (mesa) {
            const fila = document.createElement("tr");
            fila.append(
                crearCelda(mesa.numero),
                crearCelda(mesa.capacidad + " personas"),
                crearCelda(mesa.estado)
            );

            const acciones = document.createElement("td");
            acciones.appendChild(crearBotonTabla("Cambiar estado", "accion-tabla", function () {
                actualizarMesa(mesa);
            }));
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    } catch (error) {
        const tabla = document.getElementById("tablaMesas");
        tabla.innerHTML = "";
        const fila = document.createElement("tr");
        const celda = crearCelda("Servicio no disponible. " + error.message);
        celda.colSpan = 4;
        fila.appendChild(celda);
        tabla.appendChild(fila);
    }
}

async function actualizarMesa(mesa) {
    const estado = window.prompt(
        "Estado: disponible, reservada, ocupada o fuera_servicio",
        mesa.estado
    );

    if (estado === null) {
        return;
    }

    const capacidadIngresada = window.prompt("Capacidad de la mesa:", mesa.capacidad);
    if (capacidadIngresada === null) {
        return;
    }

    const capacidad = Number(capacidadIngresada);

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/mesas/" + mesa.id, {
            method: "PUT",
            body: JSON.stringify({
                capacidad: capacidad,
                estado: estado
            })
        });
        mostrarNotificacion("Mesa actualizada.");
        await cargarMesas();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}
