# Restaurante XYZ - Cat Café

Proyecto con frontend y cuatro microservicios independientes.

## Estructura

- `frontend/`: HTML5, CSS3 y JavaScript Vanilla.
- `ms-auth/`: autenticación (puerto 8081).
- `ms-reservas/`: mesas y reservas (puerto 8082).
- `ms-productos/`: categorías y productos (puerto 8083).
- `ms-pedidos/`: pedidos y detalles (puerto 8084).

Cada microservicio utiliza exclusivamente su propia base de datos. El frontend consume directamente las cuatro APIs.

## Preparación

1. Si es una instalación nueva, importa los cuatro scripts SQL ubicados en las carpetas `ms-*/bd/`. Si ya habías creado las bases de datos, ejecuta `migracion_tokens_revocados.sql` en MySQL Workbench y no vuelvas a importar los scripts iniciales.
2. En cada microservicio copia `.env.example` como `.env`. Si ya existe un `.env`, consérvalo y agrega la variable `TOKEN_SECRET`.
3. Configura los datos de MySQL en cada `.env`.
4. Genera un secreto compartido con `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"`.
5. Coloca exactamente el mismo valor en `TOKEN_SECRET` de los cuatro `.env`.
6. Ejecuta `composer install` dentro de cada microservicio.
7. Inicia cada servicio con su archivo `iniciar.bat`.
8. Abre `frontend/index.html` mediante Live Server.

## Credenciales locales de prueba

- Usuario: `admin`
- Contraseña inicial: `admin123`

La contraseña de prueba se convierte automáticamente a un hash seguro cuando se inicia sesión correctamente por primera vez. Cambia estas credenciales antes de cualquier despliegue real.

## Sesiones

Los tokens firmados tienen una duración de una hora. El botón de cierre de sesión solicita la revocación del token en los cuatro microservicios. Para que la revocación inmediata se aplique en todos, los cuatro servicios deben estar disponibles al cerrar sesión.

## Pedidos y límites de la arquitectura

`ms-pedidos` guarda una copia del nombre y precio del producto al momento de crear el pedido. Como los microservicios no se comunican entre sí, el frontend consulta `ms-reservas` y `ms-productos` y envía a `ms-pedidos` los datos necesarios. `ms-pedidos` valida el formato y los valores recibidos, pero no puede verificar por sí solo el estado actual de la mesa ni la disponibilidad actual del producto. Esta es una limitación de la arquitectura impuesta; no debe presentarse como una validación autoritativa del servidor.

## Pruebas

La revisión estática de sintaxis PHP se puede realizar con `find . -name '*.php' -print0 | xargs -0 -n1 php -l`. La ejecución real requiere Composer, MySQL y los cuatro servicios activos.
