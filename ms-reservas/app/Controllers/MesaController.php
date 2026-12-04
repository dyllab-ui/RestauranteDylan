<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Mesa;
use App\Views\Vista;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class MesaController
{
    public function listar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $filtros = $solicitud->getQueryParams();
        $consulta = Mesa::query();

        $estado = $filtros['estado'] ?? '';
        if ($estado !== '') {
            $consulta->where('estado', $estado);
        }

        $mesas = $consulta->orderBy('numero')->get();
        $datos = [];

        foreach ($mesas as $mesa) {
            $datos[] = $mesa->datosPublicos();
        }

        return Vista::responder($respuesta, true, 'Mesas consultadas', $datos);
    }

    public function mostrar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $mesa = Mesa::find((int) $argumentos['id']);

        if ($mesa === null) {
            return Vista::responder($respuesta, false, 'No se encontró la mesa', [], 404);
        }

        return Vista::responder($respuesta, true, 'Mesa consultada', $mesa->datosPublicos());
    }

    public function crear(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $cuerpo = $this->leerCuerpo($solicitud);

        $datosMesa = [
            'numero' => trim((string) ($cuerpo['numero'] ?? '')),
            'capacidad' => filter_var($cuerpo['capacidad'] ?? null, FILTER_VALIDATE_INT),
            'estado' => (string) ($cuerpo['estado'] ?? 'disponible'),
        ];

        $errores = $this->validarCapacidadYEstado($datosMesa['capacidad'], $datosMesa['estado']);

        if ($datosMesa['numero'] === '') {
            $errores[] = 'El número o nombre de la mesa es obligatorio';
        } elseif ($this->numeroYaExiste($datosMesa['numero'])) {
            $errores[] = 'Ya existe una mesa con ese número o nombre';
        }

        if ($errores !== []) {
            return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
        }

        $mesa = Mesa::create($datosMesa);

        return Vista::responder($respuesta, true, 'Mesa creada correctamente', $mesa->datosPublicos(), 201);
    }

    public function actualizar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $mesa = Mesa::find((int) $argumentos['id']);

        if ($mesa === null) {
            return Vista::responder($respuesta, false, 'No se encontró la mesa', [], 404);
        }

        $cuerpo = $this->leerCuerpo($solicitud);

        $capacidad = filter_var($cuerpo['capacidad'] ?? $mesa->capacidad, FILTER_VALIDATE_INT);
        $estado = (string) ($cuerpo['estado'] ?? $mesa->estado);

        $errores = $this->validarCapacidadYEstado($capacidad, $estado);

        if ($errores !== []) {
            return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
        }

        $mesa->capacidad = $capacidad;
        $mesa->estado = $estado;
        $mesa->save();

        return Vista::responder($respuesta, true, 'Mesa actualizada correctamente', $mesa->datosPublicos());
    }

    private function leerCuerpo(Solicitud $solicitud): array
    {
        $cuerpo = $solicitud->getParsedBody();

        if (!is_array($cuerpo)) {
            return [];
        }

        return $cuerpo;
    }

    private function validarCapacidadYEstado(mixed $capacidad, string $estado): array
    {
        $errores = [];

        if ($capacidad === false || $capacidad === null || $capacidad <= 0) {
            $errores[] = 'La capacidad debe ser mayor a cero';
        }

        if (!in_array($estado, Mesa::ESTADOS_VALIDOS, true)) {
            $errores[] = 'El estado debe ser disponible, reservada, ocupada o fuera_servicio';
        }

        return $errores;
    }

    private function numeroYaExiste(string $numero): bool
    {
        return Mesa::whereRaw('LOWER(numero) = ?', [mb_strtolower($numero)])->exists();
    }
}
