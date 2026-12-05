const formularioPedido = document.getElementById("formPedido");
const formularioBusquedaPedidos = document.getElementById("formBuscarPedidos");
const contenedorDetallePedido = document.getElementById("detallePedido");
const selectorMesaPedido = document.getElementById("mesaPedido");
let productosDisponiblesParaPedido = [];
let mesasDisponiblesParaPedido = [];

const estadosDePedido = [
    { valor: "pendiente", texto: "Pendiente" },
    { valor: "en_preparacion", texto: "En preparación" },
    { valor: "entregado", texto: "Entregado" },
    { valor: "pagado", texto: "Pagado" },
    { valor: "cancelado", texto: "Cancelado" }
];

const estadosEditablesDePedido = ["pendiente", "en_preparacion"];

function formatearMoneda(valor) {
    return "$ " + Number(valor).toLocaleString("es-CO");
}

document.getElementById("botonNuevoPedido").addEventListener("click", async function () {
    formularioPedido.classList.toggle("oculto");
    await cargarOpcionesPedido();
});

document.getElementById("agregarProductoPedido").addEventListener("click", function () {
    crearFilaProductoPedido();
});

formularioBusquedaPedidos.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    await cargarPedidos();
});

document.getElementById("botonLimpiarBusquedaPedidos").addEventListener("click", async function () {
    formularioBusquedaPedidos.reset();
    await cargarPedidos();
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

        if (!producto || !Number.isInteger(cantidad) || cantidad < 1) {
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
        opcion.textContent = producto.nombre + " - " + formatearMoneda(producto.precio);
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

function mostrarMensajeEnTablaPedidos(mensaje) {
    const tabla = document.getElementById("tablaPedidos");
    tabla.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = crearCelda(mensaje);
    celda.colSpan = 7;
    fila.appendChild(celda);
    tabla.appendChild(fila);
}

async function cargarPedidos() {
    try {
        const consulta = construirConsulta(obtenerFormulario(formularioBusquedaPedidos));
        const resultado = await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos" + consulta);

        if (resultado.datos.length === 0) {
            mostrarMensajeEnTablaPedidos("No se encontraron pedidos.");
            return;
        }

        const tabla = document.getElementById("tablaPedidos");
        tabla.innerHTML = "";

        resultado.datos.forEach(function (pedido) {
            const fila = document.createElement("tr");
            fila.append(
                crearCelda(pedido.id),
                crearCelda(pedido.mesa_id),
                crearCelda(pedido.fecha),
                crearCelda(pedido.cantidad_total),
                crearCelda(formatearMoneda(pedido.total)),
                crearCelda(pedido.estado)
            );

            const acciones = document.createElement("td");
            acciones.appendChild(crearBotonTabla("Ver detalle", "accion-tabla", function () {
                mostrarDetallePedido(pedido.id);
            }));
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });
    } catch (error) {
        mostrarMensajeEnTablaPedidos("No se pudieron cargar los pedidos. " + error.message);
    }
}

async function actualizarDetalleYLista(identificadorPedido) {
    await cargarPedidos();
    await mostrarDetallePedido(identificadorPedido);
}

async function mostrarDetallePedido(identificadorPedido) {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido);
        const pedido = resultado.datos;
        const esEditable = estadosEditablesDePedido.includes(pedido.estado);

        if (esEditable) {
            await cargarProductosParaDetalle();
        }

        contenedorDetallePedido.innerHTML = "";
        contenedorDetallePedido.append(
            crearTituloDetallePedido(pedido),
            crearFormularioEstadoPedido(pedido),
            crearTablaDetallePedido(pedido, esEditable),
            crearResumenPedido(pedido)
        );

        if (esEditable) {
            contenedorDetallePedido.appendChild(crearFormularioAgregarProducto(pedido));
        }

        contenedorDetallePedido.appendChild(crearBotonTabla("Cerrar detalle", "boton-secundario", function () {
            contenedorDetallePedido.classList.add("oculto");
        }));

        contenedorDetallePedido.classList.remove("oculto");
        contenedorDetallePedido.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

async function cargarProductosParaDetalle() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.productos + "/productos?disponible=true");
        productosDisponiblesParaPedido = resultado.datos.filter(function (producto) {
            return producto.disponible;
        });
    } catch (error) {
        productosDisponiblesParaPedido = [];
        mostrarNotificacion("No se pudieron cargar los productos. " + error.message);
    }
}

function crearTituloDetallePedido(pedido) {
    const titulo = document.createElement("h3");
    titulo.textContent = "Pedido #" + pedido.id + " - Mesa " + pedido.mesa_id + " - " + pedido.fecha + " " + pedido.hora;
    return titulo;
}

function crearFormularioEstadoPedido(pedido) {
    const formulario = document.createElement("form");
    formulario.className = "formulario formulario-compacto";

    const selectorEstado = document.createElement("select");
    selectorEstado.setAttribute("aria-label", "Estado del pedido");

    estadosDePedido.forEach(function (estadoDePedido) {
        const opcion = document.createElement("option");
        opcion.value = estadoDePedido.valor;
        opcion.textContent = estadoDePedido.texto;
        selectorEstado.appendChild(opcion);
    });

    selectorEstado.value = pedido.estado;

    const botonGuardar = document.createElement("button");
    botonGuardar.className = "boton-principal";
    botonGuardar.textContent = "Guardar estado";

    formulario.append(selectorEstado, botonGuardar);

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();
        await cambiarEstadoPedido(pedido.id, selectorEstado.value);
    });

    return formulario;
}

async function cambiarEstadoPedido(identificadorPedido, estado) {
    try {
        await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido, {
            method: "PUT",
            body: JSON.stringify({ estado: estado })
        });
        mostrarNotificacion("Estado actualizado.");
        await actualizarDetalleYLista(identificadorPedido);
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

function crearTablaDetallePedido(pedido, esEditable) {
    const contenedorTabla = document.createElement("div");
    contenedorTabla.className = "tabla-contenedor";

    const tabla = document.createElement("table");
    const encabezado = document.createElement("thead");
    const filaEncabezado = document.createElement("tr");
    const titulos = ["Producto", "Cantidad", "Precio", "Subtotal"];

    if (esEditable) {
        titulos.push("Acción");
    }

    titulos.forEach(function (titulo) {
        const celdaTitulo = document.createElement("th");
        celdaTitulo.textContent = titulo;
        filaEncabezado.appendChild(celdaTitulo);
    });

    encabezado.appendChild(filaEncabezado);

    const cuerpo = document.createElement("tbody");

    pedido.detalles.forEach(function (detalle) {
        const fila = document.createElement("tr");
        const celdaCantidad = document.createElement("td");
        let campoCantidad = null;

        if (esEditable) {
            campoCantidad = document.createElement("input");
            campoCantidad.type = "number";
            campoCantidad.min = "1";
            campoCantidad.value = detalle.cantidad;
            campoCantidad.setAttribute("aria-label", "Cantidad de " + detalle.nombre_producto);
            celdaCantidad.appendChild(campoCantidad);
        } else {
            celdaCantidad.textContent = detalle.cantidad;
        }

        fila.appendChild(crearCelda(detalle.nombre_producto));
        fila.appendChild(celdaCantidad);
        fila.appendChild(crearCelda(formatearMoneda(detalle.precio_unitario)));
        fila.appendChild(crearCelda(formatearMoneda(detalle.subtotal)));

        if (esEditable) {
            const acciones = document.createElement("td");
            acciones.appendChild(crearBotonTabla("Guardar cantidad", "accion-tabla", async function () {
                await modificarCantidadDeDetalle(pedido.id, detalle.id, campoCantidad.value);
            }));
            acciones.appendChild(crearBotonTabla("Quitar", "accion-tabla", async function () {
                await quitarProductoDelPedido(pedido.id, detalle);
            }));
            fila.appendChild(acciones);
        }

        cuerpo.appendChild(fila);
    });

    tabla.append(encabezado, cuerpo);
    contenedorTabla.appendChild(tabla);
    return contenedorTabla;
}

function crearResumenPedido(pedido) {
    const resumen = document.createElement("p");
    resumen.textContent = "Productos: " + pedido.cantidad_total +
        " | Subtotal: " + formatearMoneda(pedido.subtotal) +
        " | Total: " + formatearMoneda(pedido.total);
    return resumen;
}

async function modificarCantidadDeDetalle(identificadorPedido, identificadorDetalle, textoCantidad) {
    const cantidad = Number(textoCantidad);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        mostrarNotificacion("La cantidad debe ser un número entero mayor que cero.");
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido + "/productos/" + identificadorDetalle, {
            method: "PUT",
            body: JSON.stringify({ cantidad: cantidad })
        });
        mostrarNotificacion("Cantidad actualizada.");
        await actualizarDetalleYLista(identificadorPedido);
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

async function quitarProductoDelPedido(identificadorPedido, detalle) {
    const confirmar = window.confirm("¿Deseas quitar " + detalle.nombre_producto + " del pedido?");

    if (!confirmar) {
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.pedidos + "/pedidos/" + identificadorPedido + "/productos/" + detalle.id, {
            method: "DELETE"
        });
        mostrarNotificacion("Producto eliminado del pedido.");
        await actualizarDetalleYLista(identificadorPedido);
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

function crearFormularioAgregarProducto(pedido) {
    const formulario = document.createElement("form");
    formulario.className = "formulario formulario-compacto";

    const selectorProducto = document.createElement("select");
    selectorProducto.required = true;
    selectorProducto.setAttribute("aria-label", "Producto a agregar");

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccionar producto";
    selectorProducto.appendChild(opcionInicial);

    productosDisponiblesParaPedido.forEach(function (producto) {
        const opcion = document.createElement("option");
        opcion.value = producto.id;
        opcion.textContent = producto.nombre + " - " + formatearMoneda(producto.precio);
        selectorProducto.appendChild(opcion);
    });

    const campoCantidad = document.createElement("input");
    campoCantidad.type = "number";
    campoCantidad.min = "1";
    campoCantidad.value = "1";
    campoCantidad.required = true;
    campoCantidad.setAttribute("aria-label", "Cantidad a agregar");

    const botonAgregar = document.createElement("button");
    botonAgregar.className = "boton-principal";
    botonAgregar.textContent = "Agregar producto";

    formulario.append(selectorProducto, campoCantidad, botonAgregar);

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();
        await agregarProductoAlPedido(pedido.id, Number(selectorProducto.value), Number(campoCantidad.value));
    });

    return formulario;
}

async function agregarProductoAlPedido(identificadorPedido, identificadorProducto, cantidad) {
    const producto = productosDisponiblesParaPedido.find(function (elemento) {
        return elemento.id === identificadorProducto;
    });

    if (!producto || !Number.isInteger(cantidad) || cantidad < 1) {
        mostrarNotificacion("Producto o cantidad no válidos.");
        return;
    }

    try {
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
        mostrarNotificacion("Producto agregado al pedido.");
        await actualizarDetalleYLista(identificadorPedido);
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}
