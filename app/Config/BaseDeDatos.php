<?php

declare(strict_types=1);

namespace App\Config;

use Dotenv\Dotenv;
use Illuminate\Database\Capsule\Manager as Capsula;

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
    }
}
