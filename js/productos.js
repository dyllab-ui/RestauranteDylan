const formularioProducto = document.getElementById("formProducto");
const selectorCategoriaProducto = document.getElementById("categoriaProducto");
let productosCargados = [];

formularioProducto.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const datos = obtenerFormulario(formularioProducto);
    const identificador = datos.id;
    delete datos.id;
    datos.precio = Number(datos.precio);
    datos.categoria_id = Number(datos.categoria_id);
    datos.disponible = formularioProducto.elements.disponible.checked;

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

document.getElementById("botonNuevoProducto").addEventListener("click", async function () {
    limpiarFormularioProducto();
    formularioProducto.classList.toggle("oculto");
    await cargarCategoriasProducto();
});

async function cargarCategoriasProducto() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.productos + "/categorias");
        selectorCategoriaProducto.innerHTML = "<option value=''>Seleccionar categoría</option>";

        resultado.datos.forEach(function (categoria) {
            const opcion = document.createElement("option");
            opcion.value = categoria.id;
            opcion.textContent = categoria.nombre;
            selectorCategoriaProducto.appendChild(opcion);
        });
    } catch (error) {
        mostrarNotificacion("No se pudieron cargar las categorías.");
    }
}

async function cargarProductos() {
    try {
        const resultado = await solicitar(CONFIGURACION.servicios.productos + "/productos");
        productosCargados = resultado.datos;
        const lista = document.getElementById("listaProductos");
        lista.innerHTML = "";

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
