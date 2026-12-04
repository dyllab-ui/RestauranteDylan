<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Pedido extends Model
{
    public const ESTADOS_VALIDOS = ['pendiente', 'en_preparacion', 'entregado', 'pagado', 'cancelado'];

    public const ESTADOS_EDITABLES = ['pendiente', 'en_preparacion'];

    protected $table = 'pedidos';

    protected $fillable = [
        'mesa_id',
        'fecha',
        'hora',
        'subtotal',
        'total',
        'estado',
    ];

    public function detalles(): HasMany
    {
        return $this->hasMany(DetallePedido::class, 'pedido_id');
    }

    public function estaEditable(): bool
    {
        return in_array($this->estado, self::ESTADOS_EDITABLES, true);
    }

    public function datosPublicos(bool $incluirDetalles): array
    {
        $cantidadTotal = 0;
        $detallesPublicos = [];

        foreach ($this->detalles as $detalle) {
            $cantidadTotal = $cantidadTotal + $detalle->cantidad;
            $detallesPublicos[] = $detalle->datosPublicos();
        }

        $datos = [
            'id' => $this->id,
            'mesa_id' => $this->mesa_id,
            'fecha' => $this->fecha,
            'hora' => $this->hora,
            'subtotal' => (float) $this->subtotal,
            'total' => (float) $this->total,
            'cantidad_total' => $cantidadTotal,
            'estado' => $this->estado,
        ];

        if ($incluirDetalles) {
            $datos['detalles'] = $detallesPublicos;
        }

        return $datos;
    }
}
