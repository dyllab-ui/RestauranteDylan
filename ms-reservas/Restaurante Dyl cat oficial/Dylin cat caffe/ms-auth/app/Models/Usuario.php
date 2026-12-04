<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Usuario extends Model
{
    protected $table = 'usuarios';

    protected $fillable = [
        'nombre',
        'correo',
        'usuario',
        'contrasena',
        'rol',
        'token',
        'sesion_activa',
        'estado',
    ];

    protected $hidden = [
        'contrasena',
        'token',
    ];

    protected $casts = [
        'sesion_activa' => 'boolean',
    ];

    public function contrasenaCoincide(string $contrasenaIngresada): bool
    {
        $informacionClave = password_get_info($this->contrasena);
        $estaCifrada = $informacionClave['algo'] !== null;

        if ($estaCifrada) {
            return password_verify($contrasenaIngresada, $this->contrasena);
        }

        if (hash_equals($this->contrasena, $contrasenaIngresada)) {
            $this->contrasena = password_hash($contrasenaIngresada, PASSWORD_DEFAULT);
            $this->save();
            return true;
        }

        return false;
    }

    public function estaActivo(): bool
    {
        return $this->estado === 'activo';
    }

    public function datosPublicos(): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'correo' => $this->correo,
            'usuario' => $this->usuario,
            'rol' => $this->rol,
        ];
    }
}
