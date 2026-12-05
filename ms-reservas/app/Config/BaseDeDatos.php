<?php

declare(strict_types=1);

namespace App\Config;

use Dotenv\Dotenv;
use Illuminate\Database\Capsule\Manager as Capsula;
use Illuminate\Database\Schema\Blueprint;

final class BaseDeDatos
{
    public static function conectar(string $rutaRaiz): void
    {
        $entorno = Dotenv::createImmutable($rutaRaiz);
        $entorno->load();
        $entorno->required([
            'DB_HOST',
            'DB_PORT',
            'DB_DATABASE',
            'DB_USERNAME',
            'TOKEN_SECRET'
        ]);

        if (strlen($_ENV['TOKEN_SECRET']) < 32) {
            throw new \RuntimeException('TOKEN_SECRET debe tener al menos 32 caracteres');
        }

        $capsula = new Capsula();
        $capsula->addConnection([
            'driver' => 'mysql',
            'host' => $_ENV['DB_HOST'],
            'port' => $_ENV['DB_PORT'],
            'database' => $_ENV['DB_DATABASE'],
            'username' => $_ENV['DB_USERNAME'],
            'password' => $_ENV['DB_PASSWORD'] ?? '',
            'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci',
            'prefix' => '',
        ]);

        $capsula->setAsGlobal();
        $capsula->bootEloquent();

        self::crearTablaDeTokensRevocados();
    }

    private static function crearTablaDeTokensRevocados(): void
    {
        $esquema = Capsula::schema();

        if ($esquema->hasTable('tokens_revocados')) {
            return;
        }

        $esquema->create('tokens_revocados', function (Blueprint $tabla): void {
            $tabla->bigIncrements('id');
            $tabla->char('token_hash', 64)->unique();
            $tabla->dateTime('expira_en');
            $tabla->timestamp('created_at')->nullable();
            $tabla->index('expira_en', 'idx_tokens_revocados_expira');
        });
    }
}
