# Frontend Restaurante XYZ

Frontend en HTML5, CSS3 y JavaScript Vanilla. No utiliza frameworks frontend.

## Ejecutar

Abre `index.html` desde un servidor local. En Visual Studio Code puedes usar Live Server. Las direcciones de los microservicios se configuran en `js/configuracion.js`.

## Diseño

La portada es la entrada de un Cat Café: una carta con huellitas que se abre con animación, gatitos animados, corazones, estrellitas y cursor de patita, en azul pastel y crema. Al abrirla se navega entre las ventanas de mesas, reservas, productos, pedidos y sesión. Cada ventana consulta su microservicio al abrirse.

## Nota

Los formularios consumen endpoints REST. Para el funcionamiento completo debes iniciar los cuatro microservicios PHP y configurar sus bases de datos.
