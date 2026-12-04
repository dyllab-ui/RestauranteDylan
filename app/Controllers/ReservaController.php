<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Mesa;
use App\Models\Reserva;
use App\Views\Vista;
use DateTime;
use Psr\Http\Message\ResponseInterface as Respuesta;
use Psr\Http\Message\ServerRequestInterface as Solicitud;

final class ReservaController
{
    private const CAMPOS_EDITABLES = [
        'nombre_cliente',
        'telefono_cliente',
        'cantidad_personas',
        'fecha',
        'hora',
        'mesa_id',
        'observaciones',
    ];

    public function listar(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $filtros = $solicitud->getQueryParams();
        $consulta = Reserva::with('mesa');

        $fecha = $filtros['fecha'] ?? '';
        if ($fecha !== '') {
            $consulta->where('fecha', $fecha);
        }

        $cliente = $filtros['cliente'] ?? '';
        if ($cliente !== '') {
            $consulta->where('nombre_cliente', 'like', '%' . $cliente . '%');
        }

        $estado = $filtros['estado'] ?? '';
        if ($estado !== '') {
            $consulta->where('estado', $estado);
        }

        $reservas = $consulta->orderBy('fecha')->orderBy('hora')->get();
        $datos = [];

        foreach ($reservas as $reserva) {
            $datos[] = $reserva->datosPublicos();
        }

        return Vista::responder($respuesta, true, 'Reservas consultadas', $datos);
    }

    public function mostrar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $reserva = Reserva::with('mesa')->find((int) $argumentos['id']);

        if ($reserva === null) {
            return Vista::responder($respuesta, false, 'No se encontró la reserva', [], 404);
        }

        return Vista::responder($respuesta, true, 'Reserva consultada', $reserva->datosPublicos());
    }

    public function crear(Solicitud $solicitud, Respuesta $respuesta): Respuesta
    {
        $cuerpo = $this->leerCuerpo($solicitud);

        $datosReserva = $this->normalizarDatos($cuerpo);
        $datosReserva['estado'] = 'pendiente';

        $errores = $this->validarReserva($datosReserva, null);

        if ($errores !== []) {
            return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
        }

        $reserva = Reserva::create($datosReserva);
        $reserva->load('mesa');

        return Vista::responder($respuesta, true, 'Reserva creada correctamente', $reserva->datosPublicos(), 201);
    }

    public function actualizar(Solicitud $solicitud, Respuesta $respuesta, array $argumentos): Respuesta
    {
        $reserva = Reserva::find((int) $argumentos['id']);

        if ($reserva === null) {
            return Vista::responder($respuesta, false, 'No se encontró la reserva', [], 404);
        }

        $cuerpo = $this->leerCuerpo($solicitud);

        $estado = (string) ($cuerpo['estado'] ?? $reserva->estado);

        if (!in_array($estado, Reserva::ESTADOS_VALIDOS, true)) {
            return Vista::responder($respuesta, false, 'El estado debe ser pendiente, confirmada, cancelada o finalizada', [], 422);
        }

        $datosReserva = $this->combinarConReservaActual($cuerpo, $reserva);
        $datosReserva['estado'] = $estado;

        if ($this->seModificaronDatosDeLaReserva($cuerpo)) {
            $errores = $this->validarReserva($datosReserva, $reserva);

            if ($errores !== []) {
                return Vista::responder($respuesta, false, implode('. ', $errores), [], 422);
            }
        }

        $reserva->update($datosReserva);
        $reserva->load('mesa');

        return Vista::responder($respuesta, true, 'Reserva actualizada correctamente', $reserva->datosPublicos());
    }

    private function leerCuerpo(Solicitud $solicitud): array
    {
        $cuerpo = $solicitud->getParsedBody();

        if (!is_array($cuerpo)) {
            return [];
        }

        return $cuerpo;
    }

    private function normalizarDatos(array $cuerpo): array
    {
        $observaciones = trim((string) ($cuerpo['observaciones'] ?? ''));

        return [
            'nombre_cliente' => trim((string) ($cuerpo['nombre_cliente'] ?? '')),
            'telefono_cliente' => trim((string) ($cuerpo['telefono_cliente'] ?? '')),
            'cantidad_personas' => filter_var($cuerpo['cantidad_personas'] ?? null, FILTER_VALIDATE_INT),
            'fecha' => trim((string) ($cuerpo['fecha'] ?? '')),
            'hora' => $this->normalizarHora(trim((string) ($cuerpo['hora'] ?? ''))),
            'mesa_id' => filter_var($cuerpo['mesa_id'] ?? null, FILTER_VALIDATE_INT),
            'observaciones' => $observaciones === '' ? null : $observaciones,
        ];
    }

    private function combinarConReservaActual(array $cuerpo, Reserva $reserva): array
    {
        $datosActuales = [];

        foreach (self::CAMPOS_EDITABLES as $campo) {
            $datosActuales[$campo] = $reserva->$campo;
        }

        $datosNuevos = $this->normalizarDatos(array_merge($datosActuales, $cuerpo));

        return $datosNuevos;
    }

    private function seModificaronDatosDeLaReserva(array $cuerpo): bool
    {
        foreach (self::CAMPOS_EDITABLES as $campo) {
            if (array_key_exists($campo, $cuerpo)) {
                return true;
            }
        }

        return false;
    }

    private function normalizarHora(string $hora): string
    {
        if (preg_match('/^\d{2}:\d{2}$/', $hora) === 1) {
            return $hora . ':00';
        }

        return $hora;
    }

    private function validarReserva(array $datosReserva, ?Reserva $reservaActual): array
    {
        $errores = [];

        if ($datosReserva['nombre_cliente'] === '') {
            $errores[] = 'El nombre del cliente es obligatorio';
        }

        if ($datosReserva['telefono_cliente'] === '') {
            $errores[] = 'El teléfono es obligatorio';
        }

        $cantidadPersonas = $datosReserva['cantidad_personas'];
        $cantidadEsValida = $cantidadPersonas !== false && $cantidadPersonas !== null && $cantidadPersonas > 0;

        if (!$cantidadEsValida) {
            $errores[] = 'La cantidad de personas debe ser mayor a cero';
        }

        $fechaEsValida = $this->fechaTieneFormatoValido($datosReserva['fecha']);

        if (!$fechaEsValida) {
            $errores[] = 'La fecha no es válida';
        } elseif ($this->debeValidarFechaPasada($datosReserva['fecha'], $reservaActual)) {
            $errores[] = 'No se permiten reservas en fechas pasadas';
        }

        $horaEsValida = preg_match('/^\d{2}:\d{2}:\d{2}$/', $datosReserva['hora']) === 1;

        if (!$horaEsValida) {
            $errores[] = 'La hora no es válida';
        }

        $mesa = Mesa::find((int) $datosReserva['mesa_id']);

        if ($mesa === null) {
            $errores[] = 'La mesa seleccionada no existe';
            return $errores;
        }

        if ($mesa->estado === 'fuera_servicio') {
            $errores[] = 'La mesa está fuera de servicio';
        }

        if ($cantidadEsValida && $cantidadPersonas > $mesa->capacidad) {
            $errores[] = 'La cantidad de personas supera la capacidad máxima de la mesa';
        }

        if ($fechaEsValida && $horaEsValida && $this->mesaYaReservada($datosReserva, $reservaActual)) {
            $errores[] = 'La mesa ya está reservada en esa fecha y hora';
        }

        return $errores;
    }

    private function fechaTieneFormatoValido(string $fecha): bool
    {
        $fechaConvertida = DateTime::createFromFormat('Y-m-d', $fecha);

        if ($fechaConvertida === false) {
            return false;
        }

        return $fechaConvertida->format('Y-m-d') === $fecha;
    }

    private function debeValidarFechaPasada(string $fecha, ?Reserva $reservaActual): bool
    {
        $fechaHoy = date('Y-m-d');

        if ($reservaActual !== null && $reservaActual->fecha === $fecha) {
            return false;
        }

        return $fecha < $fechaHoy;
    }

    private function mesaYaReservada(array $datosReserva, ?Reserva $reservaActual): bool
    {
        $consulta = Reserva::where('mesa_id', $datosReserva['mesa_id'])
            ->where('fecha', $datosReserva['fecha'])
            ->where('hora', $datosReserva['hora'])
            ->whereIn('estado', Reserva::ESTADOS_QUE_OCUPAN_MESA);

        if ($reservaActual !== null) {
            $consulta->where('id', '!=', $reservaActual->id);
        }

        return $consulta->exists();
    }
}
