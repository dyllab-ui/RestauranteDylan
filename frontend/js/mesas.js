const formularioMesa = document.getElementById("formMesa");
const formularioEdicionMesa = document.getElementById("formEditarMesa");

document.getElementById("botonNuevaMesa").addEventListener("click", function () {
    formularioEdicionMesa.classList.add("oculto");
    formularioMesa.classList.toggle("oculto");
});

document.getElementById("botonCancelarEdicionMesa").addEventListener("click", function () {
    formularioEdicionMesa.classList.add("oculto");
});

formularioMesa.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioMesa);
    datos.numero = datos.numero.trim();
    datos.capacidad = Number(datos.capacidad);

    if (datos.numero === "") {
        mostrarNotificacion("El número o nombre de la mesa es obligatorio.");
        return;
    }

    if (!Number.isInteger(datos.capacidad) || datos.capacidad < 1) {
        mostrarNotificacion("La capacidad debe ser un número entero mayor a cero.");
        return;
    }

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

formularioEdicionMesa.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioEdicionMesa);
    const capacidad = Number(datos.capacidad);

    if (!Number.isInteger(capacidad) || capacidad < 1) {
        mostrarNotificacion("La capacidad debe ser un número entero mayor a cero.");
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.reservas + "/mesas/" + datos.id, {
            method: "PUT",
            body: JSON.stringify({
                capacidad: capacidad,
                estado: datos.estado
            })
        });
        mostrarNotificacion("Mesa actualizada.");
        formularioEdicionMesa.classList.add("oculto");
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
            acciones.appendChild(crearBotonTabla("Editar", "accion-tabla", function () {
                abrirEdicionMesa(mesa);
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

function abrirEdicionMesa(mesa) {
    formularioMesa.classList.add("oculto");
    formularioEdicionMesa.elements.id.value = mesa.id;
    formularioEdicionMesa.elements.numero.value = mesa.numero;
    formularioEdicionMesa.elements.capacidad.value = mesa.capacidad;
    formularioEdicionMesa.elements.estado.value = mesa.estado;
    formularioEdicionMesa.classList.remove("oculto");
    formularioEdicionMesa.scrollIntoView({ behavior: "smooth", block: "center" });
}
