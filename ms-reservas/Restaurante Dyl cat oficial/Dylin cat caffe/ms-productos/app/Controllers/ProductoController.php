<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Categoria;
use App\Models\Producto;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class ProductoController
{
    public function listar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $filtros = $solicitud->getQueryParams();
        $consulta = Producto::with('categoria');

        $identificadorCategoria = $filtros['categoria_id'] ?? '';
        if ($identificadorCategoria !== '') {
            $consulta->where('categoria_id', (int) $identificadorCategoria);
        }

        $nombreCategoria = $filtros['categoria'] ?? '';
        if ($nombreCategoria !== '') {
            $consulta->whereHas('categoria', function ($subconsulta) use ($nombreCategoria) {
                $subconsulta->where('nombre', $nombreCategoria);
            });
        }

        $disponibilidad = $filtros['disponible'] ?? '';
        if ($disponibilidad !== '') {
            $consulta->where('disponible', filter_var($disponibilidad, FILTER_VALIDATE_BOOLEAN));
        }

        $productos = $consulta->orderBy('nombre')->get();
        $datos = [];

        foreach ($productos as $producto) {
            $datos[] = $producto->datosPublicos();
        }

        return Vista::responder($respuesta, true, 'Productos consultados', $datos);
    }

    public function mostrar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $producto = Producto::with('categoria')->find((int) $argumentos['id']);

        if ($producto === null) {
            return Vista::responder($respuesta, false, 'No se encontró el producto', [], 404);
        }

        return Vista::responder($respuesta, true, 'Producto consultado', $producto->datosPublicos());
    }

    public function crear(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $cuerpo = $this->leerCuerpo($solicitud);

        $datosProducto = [
            'nombre' => trim((string) ($cuerpo['nombre'] ?? '')),
            'descripcion' => trim((string) ($cuerpo['descripcion'] ?? '')),
            'precio' => $cuerpo['precio'] ?? null,
            'disponible' => $this->leerDisponibilidad($cuerpo, true),
            'categoria_id' => $cuerpo['categoria_id'] ?? null,
        ];

        $errores = $this->validarProducto($datosProducto, null);

        if ($errores !== []) {
            return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
        }

        $producto = Producto::create($datosProducto);
        $producto->load('categoria');

        return Vista::responder($respuesta, true, 'Producto creado correctamente', $producto->datosPublicos(), 201);
    }

    public function actualizar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $producto = Producto::find((int) $argumentos['id']);

        if ($producto === null) {
            return Vista::responder($respuesta, false, 'No se encontró el producto', [], 404);
        }

        $cuerpo = $this->leerCuerpo($solicitud);

        $datosProducto = [
            'nombre' => trim((string) ($cuerpo['nombre'] ?? $producto->nombre)),
            'descripcion' => trim((string) ($cuerpo['descripcion'] ?? $producto->descripcion)),
            'precio' => $cuerpo['precio'] ?? $producto->precio,
            'disponible' => $this->leerDisponibilidad($cuerpo, $producto->disponible),
            'categoria_id' => $cuerpo['categoria_id'] ?? $producto->categoria_id,
        ];

        $errores = $this->validarProducto($datosProducto, $producto->id);

        if ($errores !== []) {
            return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
        }

        $producto->update($datosProducto);
        $producto->load('categoria');

        return Vista::responder($respuesta, true, 'Producto actualizado correctamente', $producto->datosPublicos());
    }

    public function eliminar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $producto = Producto::find((int) $argumentos['id']);

        if ($producto === null) {
            return Vista::responder($respuesta, false, 'No se encontró el producto', [], 404);
        }

        $producto->delete();

        return Vista::responder($respuesta, true, 'Producto eliminado correctamente');
    }

    private function leerCuerpo(Solicitud $solicitud): array
    {
        $cuerpo = $solicitud->getParsedBody();

        if (!is_array($cuerpo)) {
            return [];
        }

        return $cuerpo;
    }

    private function leerDisponibilidad(array $cuerpo, bool $valorPorDefecto): bool
    {
        if (!array_key_exists('disponible', $cuerpo)) {
            return $valorPorDefecto;
        }

        return filter_var($cuerpo['disponible'], FILTER_VALIDATE_BOOLEAN);
    }

    private function validarProducto(array $datosProducto, ?int $identificadorActual): array
    {
        $errores = [];

        if ($datosProducto['nombre'] === '') {
            $errores[] = 'El nombre del producto es obligatorio';
        }

        $precio = $datosProducto['precio'];
        if ($precio === null || !is_numeric($precio) || (float) $precio <= 0) {
            $errores[] = 'El precio debe ser mayor a cero';
        }

        $categoria = Categoria::find((int) $datosProducto['categoria_id']);
        if ($categoria === null) {
            $errores[] = 'La categoría seleccionada no existe';
        }

        if ($datosProducto['nombre'] !== '' && $this->nombreYaExiste($datosProducto['nombre'], $identificadorActual)) {
            $errores[] = 'Ya existe un producto con ese nombre';
        }

        return $errores;
    }

    private function nombreYaExiste(string $nombre, ?int $identificadorActual): bool
    {
        $consulta = Producto::whereRaw('LOWER(nombre) = ?', [mb_strtolower($nombre)]);

        if ($identificadorActual !== null) {
            $consulta->where('id', '!=', $identificadorActual);
        }

        return $consulta->exists();
    }
}
