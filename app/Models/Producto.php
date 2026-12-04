<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Producto extends Model
{
    protected $table = 'productos';

    protected $fillable = [
        'nombre',
        'descripcion',
        'precio',
        'disponible',
        'categoria_id',
    ];

    protected $casts = [
        'disponible' => 'boolean',
    ];

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(Categoria::class, 'categoria_id');
    }

    public function datosPublicos(): array
    {
        $nombreCategoria = '';

        if ($this->categoria !== null) {
            $nombreCategoria = $this->categoria->nombre;
        }

        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'descripcion' => $this->descripcion ?? '',
            'precio' => (float) $this->precio,
            'disponible' => $this->disponible,
            'categoria_id' => $this->categoria_id,
            'categoria' => $nombreCategoria,
        ];
    }
}
