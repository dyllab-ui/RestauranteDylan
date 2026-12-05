const formularioProducto = document.getElementById("formProducto");
const formularioBusquedaProductos = document.getElementById("formBuscarProductos");
const selectorCategoriaProducto = document.getElementById("categoriaProducto");
const selectorCategoriaBusqueda = document.getElementById("categoriaBusquedaProducto");
let productosCargados = [];

formularioProducto.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioProducto);
    const identificador = datos.id;
    delete datos.id;
    datos.nombre = datos.nombre.trim();
    datos.precio = Number(datos.precio);
    datos.categoria_id = Number(datos.categoria_id);
    datos.disponible = formularioProducto.elements.disponible.checked;

    if (datos.nombre === "") {
        mostrarNotificacion("El nombre del producto no puede estar vacío.");
        return;
    }

    if (!Number.isFinite(datos.precio) || datos.precio <= 0) {
        mostrarNotificacion("El precio debe ser mayor a cero.");
        return;
    }

    const esEdicion = identificador !== "";
    const url = CONFIGURACION.servicios.productos + "/productos" + (esEdicion ? "/" + identificador : "");

    try {
        await solicitar(url, {
            method: esEdicion ? "PUT" : "POST",
            body: JSON.stringify(datos)
        });

        mostrarNotificacion(esEdicion ? "Producto actualizado." : "Producto guardado.");
        limpiarFormularioProducto();
        await cargarProductos();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
});

formularioBusquedaProductos.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    await cargarProductos();
});

document.getElementById("botonLimpiarBusquedaProductos").addEventListener("click", async function () {
    formularioBusquedaProductos.reset();
    await cargarProductos();
});

document.getElementById("botonNuevoProducto").addEventListener("click", async function () {
    limpiarFormularioProducto();
    formularioProducto.classList.toggle("oculto");
    await cargarCategoriasProducto();
});

function llenarSelectorDeCategorias(selectorCategoria, textoInicial, categorias) {
    const valorSeleccionado = selectorCategoria.value;
    selectorCategoria.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = textoInicial;
    selectorCategoria.appendChild(opcionInicial);

    categorias.forEach(function (categoria) {
        const opcion = document.createElement("option");
        opcion.value = categoria.id;
        opcion.textContent = categoria.nombre;
        selectorCategoria.appendChild(opcion);
    });

    selectorCategoria.value = valorSeleccionado;
}

async function cargarCategoriasProducto() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.productos + "/categorias");
        llenarSelectorDeCategorias(selectorCategoriaProducto, "Seleccionar categoría", resultado.datos);
        llenarSelectorDeCategorias(selectorCategoriaBusqueda, "Todas las categorías", resultado.datos);
    } catch (error) {
        mostrarNotificacion("No se pudieron cargar las categorías. " + error.message);
    }
}

async function cargarProductos() {
    try {
        const consulta = construirConsulta(obtenerFormulario(formularioBusquedaProductos));
        const resultado = await solicitar(CONFIGURACION.servicios.productos + "/productos" + consulta);
        productosCargados = resultado.datos;
        const lista = document.getElementById("listaProductos");
        lista.innerHTML = "";

        if (productosCargados.length === 0) {
            const mensajeVacio = document.createElement("p");
            mensajeVacio.textContent = "No se encontraron productos.";
            lista.appendChild(mensajeVacio);
            return;
        }

        productosCargados.forEach(function (producto) {
            const tarjeta = document.createElement("article");
            tarjeta.className = "producto-tarjeta";

            const icono = document.createElement("span");
            icono.textContent = "✧";
            const titulo = document.createElement("h3");
            titulo.textContent = producto.nombre;
            const descripcion = document.createElement("p");
            descripcion.textContent = producto.descripcion || "Sin descripción";
            const categoria = document.createElement("p");
            categoria.textContent = "Categoría: " + (producto.categoria || "Sin categoría");
            const precio = document.createElement("strong");
            precio.textContent = "$ " + Number(producto.precio).toLocaleString("es-CO") + " COP";
            const disponibilidad = document.createElement("p");
            disponibilidad.textContent = producto.disponible ? "Disponible" : "No disponible";

            const acciones = document.createElement("div");
            acciones.className = "acciones-producto";
            acciones.appendChild(crearBotonTabla("Editar", "accion-tabla", function () {
                editarProducto(producto);
            }));
            acciones.appendChild(crearBotonTabla("Eliminar", "accion-tabla", function () {
                eliminarProducto(producto);
            }));

            tarjeta.append(icono, titulo, descripcion, categoria, precio, disponibilidad, acciones);
            lista.appendChild(tarjeta);
        });
    } catch (error) {
        mostrarNotificacion("No se pudo cargar el menú. " + error.message);
    }
}

async function editarProducto(producto) {
    await cargarCategoriasProducto();
    formularioProducto.elements.id.value = producto.id;
    formularioProducto.elements.nombre.value = producto.nombre;
    formularioProducto.elements.precio.value = producto.precio;
    formularioProducto.elements.categoria_id.value = producto.categoria_id;
    formularioProducto.elements.descripcion.value = producto.descripcion;
    formularioProducto.elements.disponible.checked = producto.disponible;
    formularioProducto.classList.remove("oculto");
    formularioProducto.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function eliminarProducto(producto) {
    const confirmar = window.confirm("¿Deseas eliminar el producto " + producto.nombre + "?");
    if (!confirmar) {
        return;
    }

    try {
        await solicitar(CONFIGURACION.servicios.productos + "/productos/" + producto.id, { method: "DELETE" });
        mostrarNotificacion("Producto eliminado.");
        await cargarProductos();
    } catch (error) {
        mostrarNotificacion(error.message);
    }
}

function limpiarFormularioProducto() {
    formularioProducto.reset();
    formularioProducto.elements.id.value = "";
    formularioProducto.elements.disponible.checked = true;
}
