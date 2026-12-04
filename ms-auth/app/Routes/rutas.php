<?php

declare(strict_types=1);

use App\Controllers\AuthController;
use App\Middleware\AuthMiddleware;
use Slim\App;

return function (App $aplicacion): void {
    $aplicacion->options('/{ruta:.*}', function ($solicitud, $respuesta) {
        return $respuesta->withStatus(204);
    });

    $aplicacion->get('/', [AuthController::class, 'estado']);

    $aplicacion->post('/login', [AuthController::class, 'iniciarSesion']);

    $aplicacion->get('/validar', [AuthController::class, 'validarSesion'])
        ->add(new AuthMiddleware());

    $aplicacion->post('/logout', [AuthController::class, 'cerrarSesion'])
        ->add(new AuthMiddleware());
};
