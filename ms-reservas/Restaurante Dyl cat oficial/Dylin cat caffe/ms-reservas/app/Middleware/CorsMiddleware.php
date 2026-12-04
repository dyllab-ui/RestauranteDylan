<?php

declare(strict_types=1);

namespace App\Middleware;

use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface as Manejador;

final class CorsMiddleware implements MiddlewareInterface
{
    public function process(Solicitud $solicitud, Manejador $manejador): Respuesta
    {
        $respuesta = $manejador->handle($solicitud);
        $origenPermitido = $_ENV['CORS_ORIGEN'] ?? '*';

        return $respuesta
            ->withHeader('Access-Control-Allow-Origin', $origenPermitido)
            ->withHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept')
            ->withHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
}
