<?php

declare(strict_types=1);

use App\Config\BaseDeDatos;
use App\Middleware\CorsMiddleware;
use Slim\Factory\AppFactory;

require __DIR__ . '/../vendor/autoload.php';

date_default_timezone_set('America/Bogota');

BaseDeDatos::conectar(dirname(__DIR__));

$mostrarDetalles = filter_var($_ENV['APP_DEBUG'] ?? false, FILTER_VALIDATE_BOOLEAN);

$aplicacion = AppFactory::create();

$aplicacion->addBodyParsingMiddleware();
$aplicacion->addRoutingMiddleware();

$manejadorErrores = $aplicacion->addErrorMiddleware($mostrarDetalles, true, true);
$manejadorErrores->getDefaultErrorHandler()->forceContentType('application/json');

$aplicacion->add(new CorsMiddleware());

$registrarRutas = require __DIR__ . '/../app/Routes/rutas.php';
$registrarRutas($aplicacion);

$aplicacion->run();
