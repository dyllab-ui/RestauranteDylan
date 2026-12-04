<?php

declare(strict_types=1);

use App\Controllers\PedidoController;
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
        return Vista::responder($respuesta, true, 'ms-pedidos activo');
    });

    $aplicacion->group('', function (RouteCollectorProxy $grupo): void {
        $grupo->post('/logout', [SesionController::class, 'cerrar']);
        $grupo->get('/pedidos', [PedidoController::class, 'listar']);
        $grupo->get('/pedidos/{id}', [PedidoController::class, 'mostrar']);
        $grupo->post('/pedidos', [PedidoController::class, 'crear']);
        $grupo->put('/pedidos/{id}', [PedidoController::class, 'cambiarEstado']);

        $grupo->post('/pedidos/{id}/productos', [PedidoController::class, 'agregarProducto']);
        $grupo->put('/pedidos/{id}/productos/{detalleId}', [PedidoController::class, 'modificarCantidad']);
        $grupo->delete('/pedidos/{id}/productos/{detalleId}', [PedidoController::class, 'eliminarProducto']);
    })->add(new AuthMiddleware());
};
