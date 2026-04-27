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

  async getAllAlerts(
    page: number = 1,
    limit: number = 50,
    filters: {
      startDate?: Date;
      endDate?: Date;
      sensorId?: string;
      tipoEvento?: string;
      estadoEnvio?: string;
      estado?: string;
      searchText?: string;
    } = {},
  ) {
    const query = this.eventoRepository
      .createQueryBuilder('evento')
      .leftJoinAndSelect('evento.sensor', 'sensor')
      .leftJoinAndSelect('notificaciones_enviadas', 'notif', 'notif.evento_alerta_id = evento.id')
      .orderBy('evento.timestampInicio', 'DESC');

    if (filters.startDate) {
      query.andWhere('evento.timestampInicio >= :startDate', { startDate: filters.startDate });
    }
    if (filters.endDate) {
      query.andWhere('evento.timestampInicio <= :endDate', { endDate: filters.endDate });
    }
    if (filters.sensorId) {
      query.andWhere('evento.sensorId = :sensorId', { sensorId: filters.sensorId });
    }
    if (filters.tipoEvento) {
      query.andWhere('evento.tipoEvento = :tipoEvento', { tipoEvento: filters.tipoEvento });
    }
    if (filters.estado) {
      query.andWhere('evento.estado = :estado', { estado: filters.estado });
    }
    if (filters.searchText) {
      query.andWhere('sensor.nombreCanal LIKE :text', { text: `%${filters.searchText}%` });
    }
    if (filters.estadoEnvio) {
      query.andWhere('notif.estado_envio = :estadoEnvio', { estadoEnvio: filters.estadoEnvio });
    }

    // Paginación
    const [data, total] = await query
      .take(limit)
      .skip((page - 1) * limit)
      .getManyAndCount();

    // Enriquecer con conteo de notificaciones y detalles
    const enrichedData = await Promise.all(
      data.map(async (evento) => {
        const [notifs, count] = await this.eventoRepository.manager
          .getRepository('notificaciones_enviadas')
          .findAndCount({ where: { eventoAlertaId: evento.id } });
        
        return {
          ...evento,
          notificacionesCount: count,
          notificaciones: notifs,
        };
      }),
    );

    return { data: enrichedData, total, page, limit };
  }

  // CU7: Consultar Predicción de Desborde (Algoritmo mejorado)
  // Diseñado para entornos de prueba con recipientes de ~10cm
  // donde cada cm representa ~10% de capacidad.
  async predictOverflow(sensorId: string) {
    const LECTURAS_NECESARIAS = 5;
    const LECTURAS_BUSCAR = 10; // buscamos más para promedios ponderados
    const UMBRAL_RIESGO_PCT = 60;

    const lastReadings = await this.lecturaRepository.find({
      where: { sensorId },
      order: { timestampLectura: 'DESC' },
      take: LECTURAS_BUSCAR,
    });

    if (lastReadings.length < 2) {
      return {
        canPredict: false,
        estado: 'insuficiente',
        nivelActualPct: null,
        velocidadCms: 0,
        velocidadPctMin: 0,
        tiempoEstimadoMin: null,
        critico: false,
        message: 'Datos insuficientes para predicción',
      };
    }

    const current = lastReadings[0];
    const nivelActualPct = Number(current.capacidadPct);

    // Si la última lectura tiene más de 30 segundos, el sensor dejó de enviar
    // cambios, por lo que asumimos que el agua está en calma.
    const ageSeconds = (new Date().getTime() - current.timestampLectura.getTime()) / 1000;
    if (ageSeconds > 30) {
      const calmaRiesgo = nivelActualPct >= UMBRAL_RIESGO_PCT;
      return {
        canPredict: true,
        estado: calmaRiesgo ? 'calma_riesgo' : 'estable',
        nivelActualPct,
        velocidadCms: 0,
        velocidadPctMin: 0,
        tiempoEstimadoMin: null,
        critico: false,
        message: calmaRiesgo
          ? `Nivel estable al ${nivelActualPct.toFixed(0)}% — Canal en vigilancia (Sin variaciones recientes)`
          : `Canal estable, sin incremento (Última actualización hace >30s)`,
      };
    }

    // Detección de Parada Inmediata (Estancamiento súbito)
    // Si en los últimos 10 segundos el nivel no ha variado absolutamente nada,
    // evitamos que el promedio ponderado "arrastre" memorias de subidas antiguas.
    let lapsoEstancado = 0;
    let esCompletamentePlano = true;
    for (let i = 1; i < lastReadings.length; i++) {
        if (Number(lastReadings[i].capacidadPct) !== nivelActualPct) {
            esCompletamentePlano = false;
            lapsoEstancado = (current.timestampLectura.getTime() - lastReadings[i-1].timestampLectura.getTime()) / 1000;
            break;
        }
    }
    if (esCompletamentePlano && lastReadings.length > 1) {
        lapsoEstancado = (current.timestampLectura.getTime() - lastReadings[lastReadings.length-1].timestampLectura.getTime()) / 1000;
    }

    if (lapsoEstancado >= 10) {
        const calmaRiesgo = nivelActualPct >= UMBRAL_RIESGO_PCT;
        return {
          canPredict: true,
          estado: calmaRiesgo ? 'calma_riesgo' : 'estable',
          nivelActualPct,
          velocidadCms: 0,
          velocidadPctMin: 0,
          tiempoEstimadoMin: null,
          critico: false,
          message: calmaRiesgo
            ? `Nivel estancado al ${nivelActualPct.toFixed(0)}% — Canal en vigilancia`
            : `Canal en calma, sin incremento reciente`,
        };
    }

    // ── Calcular velocidad promedio ponderada ──
    // Las lecturas más recientes pesan más.
    // Pares: [0,1], [1,2], [2,3], ... cada par genera una derivada discreta.
    let sumaVelocidadPct = 0;
    let sumaPesos = 0;
    let sumaVelocidadCm = 0;
    let paresValidos = 0;

    for (let i = 0; i < lastReadings.length - 1; i++) {
      const newer = lastReadings[i];
      const older = lastReadings[i + 1];
      const dtSec =
        (newer.timestampLectura.getTime() - older.timestampLectura.getTime()) / 1000;
      if (dtSec <= 0) continue;

      const dPct = Number(newer.capacidadPct) - Number(older.capacidadPct);
      const dCm = Number(newer.nivelCm) - Number(older.nivelCm);

      // Peso decreciente: el par más reciente (i=0) pesa más
      const peso = lastReadings.length - i;
      sumaVelocidadPct += (dPct / dtSec) * peso;
      sumaVelocidadCm += (dCm / dtSec) * peso;
      sumaPesos += peso;
      paresValidos++;
    }

    if (paresValidos === 0 || sumaPesos === 0) {
      return {
        canPredict: false,
        estado: 'insuficiente',
        nivelActualPct,
        velocidadCms: 0,
        velocidadPctMin: 0,
        tiempoEstimadoMin: null,
        critico: false,
        message: 'Error en timestamps de lecturas',
      };
    }

    const velocidadPctSec = sumaVelocidadPct / sumaPesos; // %/seg promedio ponderado
    const velocidadCms = sumaVelocidadCm / sumaPesos;     // cm/seg promedio ponderado
    const velocidadPctMin = velocidadPctSec * 60;          // %/min

    // ── Determinar estado ──
    // Umbral de "calma": velocidad ~0 (tolerancia ±0.5 %/min)
    const esCalma = Math.abs(velocidadPctMin) < 0.5;
    const esBajando = velocidadPctMin < -0.5;
    const esSubiendo = velocidadPctMin >= 0.5;

    // CASO 1: Nivel bajando
    if (esBajando) {
      return {
        canPredict: true,
        estado: 'descendiendo',
        nivelActualPct,
        velocidadCms,
        velocidadPctMin,
        tiempoEstimadoMin: null,
        critico: false,
        message: 'Nivel en descenso',
      };
    }

    // CASO 2: Nivel en calma (velocidad ≈ 0) pero por encima del umbral de riesgo
    if (esCalma && nivelActualPct >= UMBRAL_RIESGO_PCT) {
      return {
        canPredict: true,
        estado: 'calma_riesgo',
        nivelActualPct,
        velocidadCms,
        velocidadPctMin,
        tiempoEstimadoMin: null,
        critico: false,
        message: `Nivel estable al ${nivelActualPct.toFixed(0)}% — Canal en vigilancia`,
      };
    }

    // CASO 3: Nivel en calma y por debajo del umbral de riesgo
    if (esCalma) {
      return {
        canPredict: true,
        estado: 'estable',
        nivelActualPct,
        velocidadCms,
        velocidadPctMin,
        tiempoEstimadoMin: null,
        critico: false,
        message: 'Canal estable, sin incremento',
      };
    }

    // CASO 4: Nivel subiendo → proyección de desborde
    const capacidadRestantePct = 100 - nivelActualPct;
    if (velocidadPctSec <= 0) {
      // Seguridad extra por si el promedio ponderado da justo 0
      return {
        canPredict: true,
        estado: 'estable',
        nivelActualPct,
        velocidadCms,
        velocidadPctMin,
        tiempoEstimadoMin: null,
        critico: false,
        message: 'Canal estable, sin incremento',
      };
    }

    const tiempoRestanteSec = capacidadRestantePct / velocidadPctSec;
    const tiempoRestanteMin = tiempoRestanteSec / 60; // decimales para mayor precisión
    const critico = tiempoRestanteMin < 2;

    return {
      canPredict: true,
      estado: critico ? 'critico' : 'subiendo',
      nivelActualPct,
      velocidadCms,
      velocidadPctMin,
      tiempoEstimadoMin: Math.round(tiempoRestanteMin * 10) / 10, // 1 decimal
      critico,
      lecturasUsadas: paresValidos + 1,
      message: critico
        ? `¡Desborde proyectado en ${tiempoRestanteMin.toFixed(1)} min!`
        : `Desborde proyectado en ~${Math.round(tiempoRestanteMin)} min`,
    };
  }
}
