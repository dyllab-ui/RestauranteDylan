<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reserva extends Model
{
    public const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'cancelada', 'finalizada'];

    public const ESTADOS_QUE_OCUPAN_MESA = ['pendiente', 'confirmada'];

    protected $table = 'reservas';

    protected $fillable = [
        'nombre_cliente',
        'telefono_cliente',
        'cantidad_personas',
        'fecha',
        'hora',
        'observaciones',
        'estado',
        'mesa_id',
    ];

    public function mesa(): BelongsTo
    {
        return $this->belongsTo(Mesa::class, 'mesa_id');
    }

    public function datosPublicos(): array
    {
        $numeroMesa = '';

        if ($this->mesa !== null) {
            $numeroMesa = $this->mesa->numero;
        }

        return [
            'id' => $this->id,
            'nombre_cliente' => $this->nombre_cliente,
            'telefono_cliente' => $this->telefono_cliente,
            'cantidad_personas' => $this->cantidad_personas,
            'fecha' => $this->fecha,
            'hora' => $this->hora,
            'observaciones' => $this->observaciones ?? '',
            'estado' => $this->estado,
            'mesa_id' => $this->mesa_id,
            'mesa_numero' => $numeroMesa,
        ];
    }
}
