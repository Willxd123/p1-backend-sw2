import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventoAlerta, TipoEvento, EventoEstado } from '../entities/evento-alerta.entity';
import { Sensor } from '../../sensors/entities/sensor.entity';
import { LecturasService } from './lecturas.service';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { EstadoRiesgo } from '../entities/lectura-sensor.entity';

@Injectable()
export class EventoAlertaService {
  private readonly logger = new Logger(EventoAlertaService.name);

  constructor(
    @InjectRepository(EventoAlerta)
    private eventoRepository: Repository<EventoAlerta>,
    private lecturasService: LecturasService,
    private notificationsService: NotificationsService,
  ) {}

  async procesarTransiciones(sensor: Sensor, nivelActualPct: number, estadoRiesgo: EstadoRiesgo) {
    // 1. Obtener alertas activas para este sensor
    const activeAlerts = await this.eventoRepository.find({
      where: { sensorId: sensor.id, estado: EventoEstado.ACTIVO },
    });

    const activeType = activeAlerts.length > 0 ? activeAlerts[0].tipoEvento : TipoEvento.RESOLUCION;

    // 2. Determinar el NUEVO tipo de evento que corresponde según el nivel actual
    let targetType: TipoEvento = TipoEvento.RESOLUCION;

    if (nivelActualPct < sensor.umbralNormalPct) {
      targetType = TipoEvento.RESOLUCION;
    } else if (nivelActualPct >= sensor.umbralAlertaPct) {
      // Intentar predicción crítica primero
      let isCritical = false;
      try {
        const prediction = await this.lecturasService.predictOverflow(sensor.id);
        if (prediction.canPredict && prediction.critico) {
          isCritical = true;
        }
      } catch (e) {
        this.logger.debug('No se pudo calcular predicción crítica');
      }

      targetType = isCritical ? TipoEvento.PREDICCION_CRITICA : TipoEvento.ALERTA_ROJA;
    } else if (nivelActualPct >= sensor.umbralNormalPct && nivelActualPct < sensor.umbralAlertaPct) {
      targetType = TipoEvento.ALERTA_AMARILLA;
    }

    // 3. Si el estado actual es igual al que queremos transicionar, no hacemos nada extra
    if (activeType === targetType) {
      return; 
    }

    // 4. Si hay un cambio de estado: resolver alertas activas antiguas
    if (activeAlerts.length > 0) {
      await this.resolveActiveAlerts(activeAlerts);
    }

    // 5. Generar el nuevo evento
    if (targetType === TipoEvento.RESOLUCION) {
      // Evento de resolución: se abre y se cierra en el mismo instante
      await this.createImmediateEvent(sensor, TipoEvento.RESOLUCION, nivelActualPct, EventoEstado.RESUELTO);
      this.logger.log(`Zona segura y resolución para ${sensor.idUnico}. Alertas cerradas.`);
    } else {
      // Evento activo de alerta (amarilla, roja, crítica)
      const nuevoEvento = await this.createActiveEvent(sensor, targetType, nivelActualPct);
      
      // Notificar (solo al crear evento, no en cada reading)
      await this.notificationsService.triggerProximityAlert(nuevoEvento, sensor.ubicacionLat, sensor.ubicacionLon, 1500);
      this.logger.log(`Transición de estado para ${sensor.idUnico}: ${activeType} -> ${targetType}`);
    }
  }

  private async resolveActiveAlerts(alerts: EventoAlerta[]) {
    const now = new Date();
    for (const alert of alerts) {
      const duration = Math.round((now.getTime() - alert.timestampInicio.getTime()) / (1000 * 60));
      await this.eventoRepository.update(alert.id, {
        estado: EventoEstado.RESUELTO,
        timestampFin: now,
        duracionMinutos: duration,
      });
    }
  }

  private async createActiveEvent(sensor: Sensor, tipo: TipoEvento, nivel: number) {
    const evento = this.eventoRepository.create({
      sensorId: sensor.id,
      tipoEvento: tipo,
      nivelAlcanzadoPct: nivel,
      timestampInicio: new Date(),
      estado: EventoEstado.ACTIVO,
    });
    return this.eventoRepository.save(evento);
  }

  private async createImmediateEvent(sensor: Sensor, tipo: TipoEvento, nivel: number, estado: EventoEstado) {
     const now = new Date();
     const evento = this.eventoRepository.create({
      sensorId: sensor.id,
      tipoEvento: tipo,
      nivelAlcanzadoPct: nivel,
      timestampInicio: now,
      timestampFin: now,
      duracionMinutos: 0,
      estado: estado,
    });
    return this.eventoRepository.save(evento);
  }
}
