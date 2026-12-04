<?php

declare(strict_types=1);

use App\Controllers\MesaController;
use App\Controllers\ReservaController;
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
        return Vista::responder($respuesta, true, 'ms-reservas activo');
    });

    $aplicacion->group('', function (RouteCollectorProxy $grupo): void {
        $grupo->post('/logout', [SesionController::class, 'cerrar']);
        $grupo->get('/mesas', [MesaController::class, 'listar']);
        $grupo->get('/mesas/{id}', [MesaController::class, 'mostrar']);
        $grupo->post('/mesas', [MesaController::class, 'crear']);
        $grupo->put('/mesas/{id}', [MesaController::class, 'actualizar']);

        $grupo->get('/reservas', [ReservaController::class, 'listar']);
        $grupo->get('/reservas/{id}', [ReservaController::class, 'mostrar']);
        $grupo->post('/reservas', [ReservaController::class, 'crear']);
        $grupo->put('/reservas/{id}', [ReservaController::class, 'actualizar']);
    })->add(new AuthMiddleware());
};
