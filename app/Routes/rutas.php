<?php

declare(strict_types=1);

use App\Controllers\CategoriaController;
use App\Controllers\ProductoController;
use App\Middleware\AuthMiddleware;
use App\Controllers\SesionController;
use App\Views\Vista;
use Slim\App;
use Slim\Routing\RouteCollectorProxy;

return function (App $aplicacion): void {
    $aplicacion->options('/{ruta:.*}', function ($solicitud, $respuesta) {
        return $respuesta->withStatus(204);
    });

    $aplicacion->get('/', function ($solicitud, $respuesta) {
        return Vista::responder($respuesta, true, 'ms-productos activo');
    });

    $aplicacion->group('', function (RouteCollectorProxy $grupo): void {
        $grupo->post('/logout', [SesionController::class, 'cerrar']);
        $grupo->get('/categorias', [CategoriaController::class, 'listar']);

        $grupo->get('/productos', [ProductoController::class, 'listar']);
        $grupo->get('/productos/{id}', [ProductoController::class, 'mostrar']);
        $grupo->post('/productos', [ProductoController::class, 'crear']);
        $grupo->put('/productos/{id}', [ProductoController::class, 'actualizar']);
        $grupo->delete('/productos/{id}', [ProductoController::class, 'eliminar']);
    })->add(new AuthMiddleware());
};
