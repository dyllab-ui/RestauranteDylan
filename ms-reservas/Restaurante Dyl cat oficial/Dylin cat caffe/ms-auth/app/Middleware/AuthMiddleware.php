<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Security\TokenSesion;
use App\Models\Usuario;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface as Manejador;
use Slim\Psr7\Response as RespuestaSlim;

final class AuthMiddleware implements MiddlewareInterface
{
    public function process(Solicitud $solicitud, Manejador $manejador): Respuesta
    {
        $token = $this->extraerToken($solicitud);

        if ($token === null) {
            return $this->rechazar('Falta el token de sesión');
        }

        $contenido = TokenSesion::validar($token);

        if ($contenido === null || TokenSesion::estaRevocado($token)) {
            return $this->rechazar('El token no es válido, venció o la sesión fue cerrada');
        }

        $usuario = Usuario::find((int) $contenido['sub']);

        if ($usuario === null
            || !$usuario->estaActivo()
            || !$usuario->sesion_activa
            || !hash_equals((string) $usuario->token, hash('sha256', $token))) {
            return $this->rechazar('El usuario no existe o está inactivo');
        }

        $solicitud = $solicitud
            ->withAttribute('usuario', $usuario)
            ->withAttribute('usuario_id', (int) $contenido['sub'])
            ->withAttribute('usuario_rol', $contenido['rol'])
            ->withAttribute('token_sesion', $token);

        return $manejador->handle($solicitud);
    }

    private function extraerToken(Solicitud $solicitud): ?string
    {
        $cabecera = $solicitud->getHeaderLine('Authorization');

        if (stripos($cabecera, 'Bearer ') !== 0) {
            return null;
        }

        $token = trim(substr($cabecera, 7));
        return $token === '' ? null : $token;
    }

    private function rechazar(string $mensaje): Respuesta
    {
        return Vista::responder(new RespuestaSlim(), false, $mensaje, [], 401);
    }
}
