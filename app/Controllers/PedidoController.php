<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\DetallePedido;
use App\Models\Pedido;
use App\Views\Vista;
use Illuminate\Database\Capsule\Manager as Capsula;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class PedidoController
{
    public function listar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $filtros = $solicitud->getQueryParams();
        $consulta = Pedido::with('detalles');

        $estado = $filtros['estado'] ?? '';
        if ($estado !== '') {
            $consulta->where('estado', $estado);
        }

        $pedidos = $consulta->orderBy('id', 'desc')->get();
        $datos = [];

        foreach ($pedidos as $pedido) {
            $datos[] = $pedido->datosPublicos(false);
        }

        return Vista::responder($respuesta, true, 'Pedidos consultados', $datos);
    }

    public function mostrar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $pedido = Pedido::with('detalles')->find((int) $argumentos['id']);

        if ($pedido === null) {
            return Vista::responder($respuesta, false, 'No se encontró el pedido', [], 404);
        }

        return Vista::responder($respuesta, true, 'Pedido consultado', $pedido->datosPublicos(true));
    }

    public function crear(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $cuerpo = $this->leerCuerpo($solicitud);

        $identificadorMesa = filter_var($cuerpo['mesa_id'] ?? null, FILTER_VALIDATE_INT);
        $lineasSolicitadas = $cuerpo['productos'] ?? [];

        $errorMesa = $this->validarMesa($identificadorMesa, $cuerpo['mesa_estado'] ?? null);

        if ($errorMesa !== null) {
            return Vista::responder($respuesta, false, $errorMesa, [], 422);
        }

        if (!is_array($lineasSolicitadas) || $lineasSolicitadas === []) {
            return Vista::responder($respuesta, false, 'El pedido no puede estar vacío', [], 422);
        }

        $lineasValidadas = [];

        foreach ($lineasSolicitadas as $lineaSolicitada) {
            $resultadoLinea = $this->validarLinea($lineaSolicitada);

            if ($resultadoLinea['error'] !== null) {
                return Vista::responder($respuesta, false, $resultadoLinea['error'], [], 422);
            }

            $lineasValidadas[] = $resultadoLinea['linea'];
        }

        $pedido = Capsula::connection()->transaction(function () use ($identificadorMesa, $lineasValidadas) {
            $pedidoNuevo = Pedido::create([
                'mesa_id' => $identificadorMesa,
                'fecha' => date('Y-m-d'),
                'hora' => date('H:i:s'),
                'subtotal' => 0,
                'total' => 0,
                'estado' => 'pendiente',
            ]);

            foreach ($lineasValidadas as $linea) {
                $this->agregarLinea($pedidoNuevo, $linea);
            }

            $this->recalcularTotales($pedidoNuevo);

            return $pedidoNuevo;
        });

        $pedido->load('detalles');

        return Vista::responder($respuesta, true, 'Pedido registrado correctamente', $pedido->datosPublicos(true), 201);
    }

    public function cambiarEstado(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $pedido = Pedido::find((int) $argumentos['id']);

        if ($pedido === null) {
            return Vista::responder($respuesta, false, 'No se encontró el pedido', [], 404);
        }

        $cuerpo = $this->leerCuerpo($solicitud);
        $estado = (string) ($cuerpo['estado'] ?? '');

        if (!in_array($estado, Pedido::ESTADOS_VALIDOS, true)) {
            return Vista::responder($respuesta, false, 'El estado debe ser pendiente, en_preparacion, entregado, pagado o cancelado', [], 422);
        }

        $pedido->estado = $estado;
        $pedido->save();
        $pedido->load('detalles');

        return Vista::responder($respuesta, true, 'Estado del pedido actualizado', $pedido->datosPublicos(true));
    }

    public function agregarProducto(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $pedido = Pedido::find((int) $argumentos['id']);

        if ($pedido === null) {
            return Vista::responder($respuesta, false, 'No se encontró el pedido', [], 404);
        }

        if (!$pedido->estaEditable()) {
            return Vista::responder($respuesta, false, 'El pedido ya no se puede modificar', [], 422);
        }

        $resultadoLinea = $this->validarLinea($this->leerCuerpo($solicitud));

        if ($resultadoLinea['error'] !== null) {
            return Vista::responder($respuesta, false, $resultadoLinea['error'], [], 422);
        }

        $this->agregarLinea($pedido, $resultadoLinea['linea']);
        $this->recalcularTotales($pedido);
        $pedido->load('detalles');

        return Vista::responder($respuesta, true, 'Producto agregado al pedido', $pedido->datosPublicos(true));
    }

    public function modificarCantidad(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $pedido = Pedido::find((int) $argumentos['id']);

        if ($pedido === null) {
            return Vista::responder($respuesta, false, 'No se encontró el pedido', [], 404);
        }

        if (!$pedido->estaEditable()) {
            return Vista::responder($respuesta, false, 'El pedido ya no se puede modificar', [], 422);
        }

        $detalle = DetallePedido::where('pedido_id', $pedido->id)->find((int) $argumentos['detalleId']);

        if ($detalle === null) {
            return Vista::responder($respuesta, false, 'No se encontró el producto en el pedido', [], 404);
        }

        $cuerpo = $this->leerCuerpo($solicitud);
        $cantidad = filter_var($cuerpo['cantidad'] ?? null, FILTER_VALIDATE_INT);

        if ($cantidad === false || $cantidad === null || $cantidad < 1) {
            return Vista::responder($respuesta, false, 'La cantidad debe ser mayor o igual a uno', [], 422);
        }

        $detalle->cantidad = $cantidad;
        $detalle->subtotal = $cantidad * $detalle->precio_unitario;
        $detalle->save();

        $this->recalcularTotales($pedido);
        $pedido->load('detalles');

        return Vista::responder($respuesta, true, 'Cantidad actualizada', $pedido->datosPublicos(true));
    }

    public function eliminarProducto(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $pedido = Pedido::find((int) $argumentos['id']);

        if ($pedido === null) {
            return Vista::responder($respuesta, false, 'No se encontró el pedido', [], 404);
        }

        if (!$pedido->estaEditable()) {
            return Vista::responder($respuesta, false, 'El pedido ya no se puede modificar', [], 422);
        }

        $detalle = DetallePedido::where('pedido_id', $pedido->id)->find((int) $argumentos['detalleId']);

        if ($detalle === null) {
            return Vista::responder($respuesta, false, 'No se encontró el producto en el pedido', [], 404);
        }

        $cantidadDeProductosDistintos = DetallePedido::where('pedido_id', $pedido->id)->count();

        if ($cantidadDeProductosDistintos <= 1) {
            return Vista::responder($respuesta, false, 'El pedido no puede quedar vacío', [], 422);
        }

        $detalle->delete();

        $this->recalcularTotales($pedido);
        $pedido->load('detalles');

        return Vista::responder($respuesta, true, 'Producto eliminado del pedido', $pedido->datosPublicos(true));
    }

    private function leerCuerpo(Solicitud $solicitud): array
    {
        $cuerpo = $solicitud->getParsedBody();

        if (!is_array($cuerpo)) {
            return [];
        }

        return $cuerpo;
    }

    private function validarMesa(mixed $identificadorMesa, mixed $estadoMesa): ?string
    {
        if ($identificadorMesa === false || $identificadorMesa === null || $identificadorMesa < 1) {
            return 'Debes seleccionar una mesa válida';
        }

        if (!is_string($estadoMesa) || !in_array($estadoMesa, ['reservada', 'ocupada'], true)) {
            return 'La mesa debe estar reservada u ocupada para registrar un pedido';
        }

        return null;
    }

    private function validarLinea(mixed $lineaSolicitada): array
    {
        if (!is_array($lineaSolicitada)) {
            return ['error' => 'El producto del pedido no es válido', 'linea' => null];
        }

        $identificadorProducto = filter_var($lineaSolicitada['producto_id'] ?? null, FILTER_VALIDATE_INT);
        $cantidad = filter_var($lineaSolicitada['cantidad'] ?? null, FILTER_VALIDATE_INT);
        $nombreProducto = trim((string) ($lineaSolicitada['nombre_producto'] ?? ''));
        $precioUnitario = $lineaSolicitada['precio_unitario'] ?? null;
        $disponible = filter_var($lineaSolicitada['disponible'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($cantidad === false || $cantidad === null || $cantidad < 1) {
            return ['error' => 'La cantidad debe ser mayor o igual a uno', 'linea' => null];
        }

        if ($identificadorProducto === false || $identificadorProducto === null || $identificadorProducto < 1) {
            return ['error' => 'Debes seleccionar un producto válido', 'linea' => null];
        }

        if ($nombreProducto === '' || strlen($nombreProducto) > 150) {
            return ['error' => 'El nombre del producto no es válido', 'linea' => null];
        }

        if (!$disponible) {
            return ['error' => 'El producto seleccionado no está disponible', 'linea' => null];
        }

        if (!is_numeric($precioUnitario) || (float) $precioUnitario <= 0) {
            return ['error' => 'El precio del producto no es válido', 'linea' => null];
        }

        $linea = [
            'producto_id' => $identificadorProducto,
            'nombre_producto' => $nombreProducto,
            'cantidad' => $cantidad,
            'precio_unitario' => round((float) $precioUnitario, 2),
        ];

        return ['error' => null, 'linea' => $linea];
    }

    private function agregarLinea(Pedido $pedido, array $linea): void
    {
        $detalleExistente = DetallePedido::where('pedido_id', $pedido->id)
            ->where('producto_id', $linea['producto_id'])
            ->first();

        if ($detalleExistente !== null) {
            $detalleExistente->cantidad = $detalleExistente->cantidad + $linea['cantidad'];
            $detalleExistente->subtotal = $detalleExistente->cantidad * $detalleExistente->precio_unitario;
            $detalleExistente->save();
            return;
        }

        DetallePedido::create([
            'pedido_id' => $pedido->id,
            'producto_id' => $linea['producto_id'],
            'nombre_producto' => $linea['nombre_producto'],
            'cantidad' => $linea['cantidad'],
            'precio_unitario' => $linea['precio_unitario'],
            'subtotal' => $linea['cantidad'] * $linea['precio_unitario'],
        ]);
    }

    private function recalcularTotales(Pedido $pedido): void
    {
        $subtotal = DetallePedido::where('pedido_id', $pedido->id)->sum('subtotal');

        $pedido->subtotal = $subtotal;
        $pedido->total = $subtotal;
        $pedido->save();
    }
}
