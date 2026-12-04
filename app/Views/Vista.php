<?php

declare(strict_types=1);

namespace App\Views;

use Psr\Http\Message\ResponseInterface as Respuesta;

final class Vista
{
    public static function responder(
        Respuesta $respuesta,
        bool $exito,
        string $mensaje,
        array $datos = [],
        int $codigoHttp = 200,
        array $camposAdicionales = []
    ): Respuesta {
        $cuerpo = [
            'exito' => $exito,
            'mensaje' => $mensaje,
            'datos' => $datos,
        ];

        $cuerpo = array_merge($cuerpo, $camposAdicionales);

        $respuesta->getBody()->write(json_encode($cuerpo, JSON_UNESCAPED_UNICODE));

        return $respuesta
            ->withHeader('Content-Type', 'application/json; charset=utf-8')
            ->withStatus($codigoHttp);
    }
}
