import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { LecturaSensores } from '../entities/lectura-sensor.entity';
import { Sensor } from '../../sensors/entities/sensor.entity';
import { EventoAlerta } from '../entities/evento-alerta.entity';

@Injectable()
export class LecturasService {
  private readonly logger = new Logger(LecturasService.name);

  constructor(
    @InjectRepository(LecturaSensores)
    private lecturaRepository: Repository<LecturaSensores>,
    @InjectRepository(Sensor)
    private sensorRepository: Repository<Sensor>,
    @InjectRepository(EventoAlerta)
    private eventoRepository: Repository<EventoAlerta>,
  ) {}

  async getHistorical(sensorId: string, hours: number = 24) {
    const dateLimit = new Date();
    dateLimit.setHours(dateLimit.getHours() - hours);

    return this.lecturaRepository.find({
      where: {
        sensorId,
        timestampLectura: MoreThan(dateLimit),
      },
      order: {
        timestampLectura: 'ASC',
      },
    });
  }

  async getLastReading(sensorId: string) {
    return this.lecturaRepository.findOne({
      where: { sensorId },
      order: { timestampLectura: 'DESC' },
    });
  }

  async getAlerts(sensorId: string) {
    return this.eventoRepository.find({
      where: { sensorId },
      order: { timestampInicio: 'DESC' },
    });
  }

  async getAllAlerts(page: number = 1, limit: number = 50) {
    const [data, total] = await this.eventoRepository.findAndCount({
      order: { timestampInicio: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
    return { data, total, page, limit };
  }

  // CU7: Consultar Predicción de Desborde
  async predictOverflow(sensorId: string) {
    const lastReadings = await this.lecturaRepository.find({
      where: { sensorId },
      order: { timestampLectura: 'DESC' },
      take: 5,
    });

    if (lastReadings.length < 2) {
      return { message: 'Datos insuficientes para predicción', canPredict: false };
    }

    const current = lastReadings[0];
    const previous = lastReadings[1];

    const timeDiffSec = (current.timestampLectura.getTime() - previous.timestampLectura.getTime()) / 1000;
    const levelDiff = Number(current.nivelCm) - Number(previous.nivelCm);

    if (timeDiffSec <= 0) return { message: 'Error en timestamps', canPredict: false };

    const velocidadCms = levelDiff / timeDiffSec;

    if (velocidadCms <= 0) {
      return { 
        canPredict: true, 
        velocidadCms, 
        message: 'Nivel estable o disminuyendo',
        tiempoEstimadoMin: null 
      };
    }

    // Supongamos que 100% de capacidad es un nivel conocido o fijo para la prueba
    // En un sistema real, esto dependería de la profundidad total del canal
    const capacidadRestantePct = 100 - current.capacidadPct;
    
    // Estimación simplificada basada en porcentaje de capacidad
    // tiempo = (100% - actual%) / velocidad de ascenso de porcentaje
    // Primero calculamos velocidad de ascenso de porcentaje
    const pctDiff = current.capacidadPct - previous.capacidadPct;
    const velocidadPctSec = pctDiff / timeDiffSec;

    if (velocidadPctSec <= 0) return { canPredict: true, velocidadCms, message: 'Nivel no sube' };

    const tiempoRestanteSec = capacidadRestantePct / velocidadPctSec;
    const tiempoRestanteMin = Math.round(tiempoRestanteSec / 60);

    return {
      canPredict: true,
      nivelActualPct: current.capacidadPct,
      velocidadCms,
      velocidadPctMin: velocidadPctSec * 60,
      tiempoEstimadoMin: tiempoRestanteMin,
      critico: tiempoRestanteMin < 2,
    };
  }
}
