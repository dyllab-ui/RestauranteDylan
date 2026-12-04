<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Security\TokenSesion;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class SesionController
{
    public function cerrar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $token = $solicitud->getAttribute('token_sesion');
        TokenSesion::revocar($token);

        return Vista::responder($respuesta, true, 'Sesión cerrada en este servicio');
    }
}
