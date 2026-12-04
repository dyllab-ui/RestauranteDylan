const formularioPedido = document.getElementById("formPedido");
const selectorMesaPedido = document.getElementById("mesaPedido");
let productosDisponiblesParaPedido = [];
let mesasDisponiblesParaPedido = [];

document.getElementById("botonNuevoPedido").addEventListener("click", async function () {
    formularioPedido.classList.toggle("oculto");
    await cargarOpcionesPedido();
});

document.getElementById("agregarProductoPedido").addEventListener("click", function () {
    crearFilaProductoPedido();
});

formularioPedido.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const identificadorMesa = Number(selectorMesaPedido.value);
    const mesaSeleccionada = mesasDisponiblesParaPedido.find(function (mesa) {
        return mesa.id === identificadorMesa;
    });

    if (!mesaSeleccionada) {
        mostrarNotificacion("Selecciona una mesa válida.");
        return;
    }

    const productos = [];
    let filaInvalida = false;

    document.querySelectorAll(".fila-producto").forEach(function (fila) {
        const identificadorProducto = Number(fila.querySelector("[name='producto_id']").value);
        const cantidad = Number(fila.querySelector("[name='cantidad']").value);
        const producto = productosDisponiblesParaPedido.find(function (elemento) {
            return elemento.id === identificadorProducto;
        });

        if (!producto || cantidad < 1) {
            filaInvalida = true;
            return;
        }

        productos.push({
            producto_id: producto.id,
            nombre_producto: producto.nombre,
            precio_unitario: producto.precio,
            disponible: producto.disponible,
            cantidad: cantidad
        });
    });

    if (filaInvalida || productos.length === 0) {
        mostrarNotificacion("Selecciona al menos un producto disponible y una cantidad válida.");
        return;
    }

    const datos = {
        mesa_id: mesaSeleccionada.id,
        mesa_estado: mesaSeleccionada.estado,
        productos: productos
    };

    try {
        await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos", {
            method: "POST",
            body: JSON.stringify(datos)
        });

        mostrarNotificacion("Pedido registrado.");
        formularioPedido.reset();
        document.getElementById("productosPedido").innerHTML = "";
        await cargarPedidos();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

async function cargarOpcionesPedido() {
    try {
        const resultados = await Promise.all([
            solicitar(CONFIGURACION.servicios.reservas + "/mesas"),
            solicitar(CONFIGURACION.servicios.productos + "/productos?disponible=true")
        ]);

        mesasDisponiblesParaPedido = resultados[0].datos.filter(function (mesa) {
            return mesa.estado === "reservada" || mesa.estado === "ocupada";
        });
        productosDisponiblesParaPedido = resultados[1].datos.filter(function (producto) {
            return producto.disponible;
        });

        selectorMesaPedido.innerHTML = "<option value=''>Seleccionar mesa ocupada o reservada</option>";
        mesasDisponiblesParaPedido.forEach(function (mesa) {
            const opcion = document.createElement("option");
            opcion.value = mesa.id;
            opcion.textContent = mesa.numero + " - " + mesa.estado;
            selectorMesaPedido.appendChild(opcion);
        });

        document.getElementById("productosPedido").innerHTML = "";
        crearFilaProductoPedido();
    } catch (error) {
        mostrarNotificacion("No se pudieron cargar mesas o productos: " + error.message);
    }
}

function crearFilaProductoPedido() {
    const contenedor = document.getElementById("productosPedido");
    const fila = document.createElement("div");
    fila.className = "fila-producto formulario-compacto";

    const selectorProducto = document.createElement("select");
    selectorProducto.name = "producto_id";
    selectorProducto.required = true;

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccionar producto";
    selectorProducto.appendChild(opcionInicial);

    productosDisponiblesParaPedido.forEach(function (producto) {
        const opcion = document.createElement("option");
        opcion.value = producto.id;
        opcion.textContent = producto.nombre + " - $ " + Number(producto.precio).toLocaleString("es-CO");
        selectorProducto.appendChild(opcion);
    });

    const campoCantidad = document.createElement("input");
    campoCantidad.name = "cantidad";
    campoCantidad.type = "number";
    campoCantidad.min = "1";
    campoCantidad.value = "1";
    campoCantidad.required = true;
    campoCantidad.setAttribute("aria-label", "Cantidad");

    const botonQuitar = crearBotonTabla("Quitar", "accion-tabla", function () {
        fila.remove();
    });

    fila.append(selectorProducto, campoCantidad, botonQuitar);
    contenedor.appendChild(fila);
}

async function cargarPedidos() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos");
        const tabla = document.getElementById("tablaPedidos");
        tabla.innerHTML = "";

        resultado.datos.forEach(function (pedido) {
            const fila = document.createElement("tr");
            fila.append(
                crearCelda(pedido.id),
                crearCelda(pedido.mesa_id),
                crearCelda(pedido.fecha),
                crearCelda("$ " + Number(pedido.total).toLocaleString("es-CO")),
                crearCelda(pedido.estado)
            );

            const acciones = document.createElement("td");
            acciones.appendChild(crearBotonTabla("Ver detalle", "accion-tabla", function () {
                gestionarPedido(pedido.id);
            }));
            acciones.appendChild(crearBotonTabla("Cambiar estado", "accion-tabla", function () {
                cambiarEstadoPedido(pedido.id);
            }));
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    } catch (error) {
        const tabla = document.getElementById("tablaPedidos");
        tabla.innerHTML = "";
        const fila = document.createElement("tr");
        const celda = crearCelda("No se pudieron cargar los pedidos. " + error.message);
        celda.colSpan = 6;
        fila.appendChild(celda);
        tabla.appendChild(fila);
    }
}

async function cambiarEstadoPedido(identificadorPedido) {
    const estado = window.prompt("Estado: pendiente, en_preparacion, entregado, pagado o cancelado");
    if (!estado) {
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido, {
            method: "PUT",
            body: JSON.stringify({ estado: estado })
        });
        mostrarNotificacion("Estado actualizado.");
        await cargarPedidos();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

async function gestionarPedido(identificadorPedido) {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido);
        const pedido = resultado.datos;
        const resumen = pedido.detalles.map(function (detalle) {
            return detalle.id + ": " + detalle.nombre_producto + " x" + detalle.cantidad;
        }).join("\n");
        const accion = window.prompt("Pedido #" + pedido.id + "\n" + resumen + "\n\nEscribe el ID del detalle que deseas modificar, o deja vacío para agregar un producto.");

        if (accion === null) {
            return;
        }

        if (accion.trim() === "") {
            const resultadoProductos = await solicitar(CONFIGURACION.servicios.productos + "/productos?disponible=true");
            productosDisponiblesParaPedido = resultadoProductos.datos.filter(function (producto) {
                return producto.disponible;
            });
            const identificadorProducto = Number(window.prompt("ID del producto disponible: " + productosDisponiblesParaPedido.map(function (producto) {
                return producto.id + " - " + producto.nombre;
            }).join(", ")));
            const cantidad = Number(window.prompt("Cantidad:"));
            const producto = productosDisponiblesParaPedido.find(function (elemento) {
                return elemento.id === identificadorProducto;
            });
            if (!producto || cantidad < 1) {
                mostrarNotificacion("Producto o cantidad no válidos.");
                return;
            }
            await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido + "/productos", {
                method: "POST",
                body: JSON.stringify({
                    producto_id: producto.id,
                    nombre_producto: producto.nombre,
                    precio_unitario: producto.precio,
                    disponible: producto.disponible,
                    cantidad: cantidad
                })
            });
        } else {
            const identificadorDetalle = Number(accion);
            const detalle = pedido.detalles.find(function (elemento) {
                return elemento.id === identificadorDetalle;
            });
            if (!detalle) {
                mostrarNotificacion("No se encontró ese detalle.");
                return;
            }
            const operacion = window.prompt("Escribe la nueva cantidad o ELIMINAR para quitar el producto:");
            if (operacion === null) {
                return;
            }
            if (operacion.toUpperCase() === "ELIMINAR") {
                await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido + "/productos/" + identificadorDetalle, { method: "DELETE" });
            } else {
                const cantidad = Number(operacion);
                if (!Number.isInteger(cantidad) || cantidad < 1) {
                    mostrarNotificacion("La cantidad debe ser un número entero mayor que cero.");
                    return;
                }
                await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido + "/productos/" + identificadorDetalle, {
                    method: "PUT",
                    body: JSON.stringify({ cantidad: cantidad })
                });
            }
        }

        mostrarNotificacion("Pedido actualizado.");
        await cargarPedidos();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}
