<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Categoria;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class CategoriaController
{
    public function listar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $categorias = Categoria::orderBy('nombre')->get();
        $datos = [];

        foreach ($categorias as $categoria) {
            $datos[] = $categoria->datosPublicos();
        }

        return Vista::responder($respuesta, true, 'Categorías consultadas', $datos);
    }
}
