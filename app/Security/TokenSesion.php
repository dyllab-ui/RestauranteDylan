<?php

declare(strict_types=1);

namespace App\Security;

use Illuminate\Database\Capsule\Manager as Capsula;

final class TokenSesion
{
    public static function crear(int $identificadorUsuario, string $rol): string
    {
        $contenido = [
            'sub' => $identificadorUsuario,
            'rol' => $rol,
            'exp' => time() + 3600,
            'jti' => bin2hex(random_bytes(16)),
        ];

        $carga = self::codificar(json_encode($contenido, JSON_UNESCAPED_UNICODE));
        $firma = self::codificar(hash_hmac('sha256', $carga, self::obtenerSecreto(), true));

        return $carga . '.' . $firma;
    }

    public static function validar(string $token): ?array
    {
        $partes = explode('.', $token);

        if (count($partes) !== 2) {
            return null;
        }

        [$carga, $firmaRecibida] = $partes;
        $firmaEsperada = self::codificar(hash_hmac('sha256', $carga, self::obtenerSecreto(), true));

        if (!hash_equals($firmaEsperada, $firmaRecibida)) {
            return null;
        }

        $contenidoJson = self::decodificar($carga);
        if ($contenidoJson === false) {
            return null;
        }

        $contenido = json_decode($contenidoJson, true);

        if (!is_array($contenido)
            || !isset($contenido['sub'], $contenido['rol'], $contenido['exp'], $contenido['jti'])
            || !is_numeric($contenido['sub'])
            || !is_numeric($contenido['exp'])
            || (int) $contenido['exp'] <= time()
            || !is_string($contenido['rol'])
            || !is_string($contenido['jti'])) {
            return null;
        }

        return $contenido;
    }

    public static function estaRevocado(string $token): bool
    {
        return Capsula::table('tokens_revocados')
            ->where('token_hash', hash('sha256', $token))
            ->exists();
    }

    public static function revocar(string $token): void
    {
        Capsula::table('tokens_revocados')->where('expira_en', '<', date('Y-m-d H:i:s'))->delete();
        $contenido = self::validar($token);

        if ($contenido === null) {
            return;
        }

        Capsula::table('tokens_revocados')->insertOrIgnore([
            'token_hash' => hash('sha256', $token),
            'expira_en' => date('Y-m-d H:i:s', (int) $contenido['exp']),
            'created_at' => date('Y-m-d H:i:s'),
        ]);
    }

    private static function obtenerSecreto(): string
    {
        $secreto = $_ENV['TOKEN_SECRET'] ?? '';

        if (strlen($secreto) < 32) {
            throw new \RuntimeException('TOKEN_SECRET debe tener al menos 32 caracteres');
        }

        return $secreto;
    }

    private static function codificar(string $valor): string
    {
        return rtrim(strtr(base64_encode($valor), '+/', '-_'), '=');
    }

    private static function decodificar(string $valor): string|false
    {
        $relleno = strlen($valor) % 4;
        if ($relleno !== 0) {
            $valor .= str_repeat('=', 4 - $relleno);
        }

        return base64_decode(strtr($valor, '-_', '+/'), true);
    }
}
