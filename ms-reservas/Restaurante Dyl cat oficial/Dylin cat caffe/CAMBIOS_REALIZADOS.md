# Cambios realizados en la revisión

## Arquitectura

- Cada microservicio configura únicamente su propia base de datos.
- Se eliminaron las variables de entorno que permitían abrir conexiones a las bases de datos de otros servicios.
- `ms-pedidos` ya no consulta directamente las tablas de `ms-reservas` ni `ms-productos`.
- El frontend consulta mesas y productos y envía a pedidos una copia de los datos necesarios para registrar el pedido.

## Autenticación

- Se incorporó un token firmado con HMAC-SHA256, con vencimiento de una hora.
- Los cuatro servicios validan la firma de manera independiente usando el mismo `TOKEN_SECRET`.
- Cada servicio conserva su propia tabla `tokens_revocados`.
- El cierre de sesión del frontend solicita la revocación directamente a los cuatro servicios.
- El microservicio de autenticación también comprueba que el usuario siga activo y que el token corresponda a la sesión más reciente.
- Las contraseñas de prueba existentes se convierten a `password_hash()` cuando se inicia sesión correctamente por primera vez.

## Frontend

- Se reemplazó el ingreso manual de IDs de mesa y producto por selectores cargados desde las APIs.
- Los pedidos envían nombre, precio y disponibilidad como datos de referencia para conservar una copia del producto.
- Se añadieron edición y eliminación de productos.
- Se añadió edición de reservas.
- Se mejoró la actualización de mesas y la gestión de productos dentro de pedidos.
- Se mantuvo la estructura visual Cat Café.

## Base de datos y configuración

- Los cuatro scripts SQL nuevos incluyen la tabla local `tokens_revocados`.
- `migracion_tokens_revocados.sql` permite agregar esas tablas a bases de datos que ya existían.
- Los archivos `.env.example` ahora incluyen `TOKEN_SECRET` y ya no incluyen conexiones a bases de datos ajenas.
- Se actualizaron los ejemplos REST de pedidos.

## Comprobaciones realizadas

- Todos los archivos PHP pasaron `php -l`.
- Todos los archivos JavaScript pasaron `node --check`.
- Se probó la creación, validación y rechazo de un token manipulado.
- Se comprobó por búsqueda que no quedan conexiones directas a bases de datos de otros microservicios.
- Se comprobó que los cuatro `composer.json` son JSON válido.

## Pendiente de prueba en el equipo local

En el entorno donde se realizó esta revisión no están instalados Composer ni el controlador PDO de MySQL. Por eso no fue posible instalar dependencias, conectarse a MySQL ni ejecutar pruebas HTTP reales contra los servicios.

Además, al no existir comunicación entre microservicios, `ms-pedidos` no puede confirmar por sí mismo que el estado de una mesa o la disponibilidad de un producto sigan vigentes en el instante de registrar el pedido. El frontend consulta los servicios correspondientes y envía esos datos como referencia; el backend de pedidos valida su formato y consistencia básica. Esta limitación debe explicarse si el profesor exige validación autoritativa desde el servidor.

## Configuración obligatoria antes de ejecutar

1. Crear los cuatro archivos `.env` copiando sus respectivos `.env.example`.
2. Generar un secreto con `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"`.
3. Pegar exactamente el mismo secreto en `TOKEN_SECRET` de los cuatro `.env`.
4. Configurar host, usuario y contraseña de MySQL en cada `.env`.
5. Si las bases de datos ya existían, ejecutar `migracion_tokens_revocados.sql`. Si son nuevas, importar los cuatro scripts SQL actualizados.
6. Ejecutar `composer install` dentro de cada microservicio.
