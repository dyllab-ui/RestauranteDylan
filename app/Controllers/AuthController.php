<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Usuario;
use App\Security\TokenSesion;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class AuthController
{
    public function estado(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        return Vista::responder($respuesta, true, 'ms-auth activo');
    }

    public function iniciarSesion(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $cuerpo = $solicitud->getParsedBody();
        if (!is_array($cuerpo)) {
            $cuerpo = [];
        }

        $identificador = $this->limpiarTexto($cuerpo['usuario'] ?? '');
        $contrasena = (string) ($cuerpo['contrasena'] ?? '');

        if ($identificador === '' || $contrasena === '') {
            return Vista::responder($respuesta, false, 'Ingresa tu usuario o correo y tu contraseña', [], 422);
        }

        $usuario = $this->buscarPorUsuarioOCorreo($identificador);

        if ($usuario === null || !$usuario->contrasenaCoincide($contrasena)) {
            return Vista::responder($respuesta, false, 'Usuario o contraseña incorrectos', [], 401);
        }

        if (!$usuario->estaActivo()) {
            return Vista::responder($respuesta, false, 'El usuario está inactivo', [], 403);
        }

        $token = TokenSesion::crear((int) $usuario->id, $usuario->rol);
        $usuario->token = hash('sha256', $token);
        $usuario->sesion_activa = true;
        $usuario->save();

        $camposAdicionales = [
            'token' => $token,
            'usuario' => $usuario->datosPublicos(),
        ];

        return Vista::responder($respuesta, true, 'Inicio de sesión exitoso', $camposAdicionales, 200, $camposAdicionales);
    }

    public function validarSesion(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $usuario = $solicitud->getAttribute('usuario');

        return Vista::responder($respuesta, true, 'Sesión activa', [
            'usuario' => $usuario->datosPublicos(),
        ]);
    }

    public function cerrarSesion(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $usuario = $solicitud->getAttribute('usuario');
        $token = $solicitud->getAttribute('token_sesion');

        TokenSesion::revocar($token);

        $usuario->token = null;
        $usuario->sesion_activa = false;
        $usuario->save();

        return Vista::responder($respuesta, true, 'Sesión cerrada correctamente');
    }

    private function buscarPorUsuarioOCorreo(string $identificador): ?Usuario
    {
        return Usuario::where('usuario', $identificador)
            ->orWhere('correo', $identificador)
            ->first();
    }

    private function limpiarTexto(mixed $valor): string
    {
        return trim((string) $valor);
    }
}
