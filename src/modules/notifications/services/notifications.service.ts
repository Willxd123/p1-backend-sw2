import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { FirebaseProvider } from '../providers/firebase.provider';
import { SubscribeDto } from '../dto/subscribe.dto';
import { UpdateGpsDto } from '../dto/update-gps.dto';
import { DispositivoSuscrito, DispositivoEstado } from '../entities/dispositivo-suscrito.entity';
import { UbicacionGpsActual } from '../entities/ubicacion-gps-actual.entity';
import { EventoAlerta } from '../../lecturas/entities/evento-alerta.entity';
import { NotificacionEnviada, EstadoEnvio } from '../entities/notificacion-enviada.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly firebaseProvider: FirebaseProvider,
    @InjectRepository(DispositivoSuscrito)
    private dispRepository: Repository<DispositivoSuscrito>,
    @InjectRepository(UbicacionGpsActual)
    private gpsRepository: Repository<UbicacionGpsActual>,
    @InjectRepository(NotificacionEnviada)
    private notificacionRepository: Repository<NotificacionEnviada>,
  ) {}

  // CU5: Suscribirse
  async subscribe(dto: SubscribeDto) {
    let dispositivo = await this.dispRepository.findOne({ where: { fcmToken: dto.fcmToken } });
    if (!dispositivo) {
      dispositivo = this.dispRepository.create({ fcmToken: dto.fcmToken });
      await this.dispRepository.save(dispositivo);
      this.logger.log(`Nuevo dispositivo suscrito (CU5): ${dispositivo.id}`);
    } else {
      dispositivo.estado = DispositivoEstado.ACTIVO;
      await this.dispRepository.save(dispositivo);
      this.logger.log(`Dispositivo reactivado: ${dispositivo.id}`);
    }
    return { status: 'success', message: 'Suscripción exitosa', data: { dispositivoId: dispositivo.id } };
  }

  // CU5: Desuscribirse
  async unsubscribe(dto: SubscribeDto) {
    const dispositivo = await this.dispRepository.findOne({ where: { fcmToken: dto.fcmToken } });
    if (dispositivo) {
      dispositivo.estado = DispositivoEstado.INACTIVO;
      await this.dispRepository.save(dispositivo);
    }
    return { status: 'success', message: 'Desuscripción exitosa' };
  }

  // CU6: Actualizar GPS
  async updateGps(dto: UpdateGpsDto) {
    const dispositivo = await this.dispRepository.findOne({ where: { fcmToken: dto.fcmToken } });
    if (!dispositivo) {
      return { status: 'error', message: 'Dispositivo no encontrado' };
    }

    let gpsActual = await this.gpsRepository.findOne({ where: { dispositivoId: dispositivo.id } });
    
    if (!gpsActual) {
      gpsActual = this.gpsRepository.create({
        dispositivo,
        dispositivoId: dispositivo.id,
      });
    }

    gpsActual.ubicacionLat = dto.ubicacionLat;
    gpsActual.ubicacionLon = dto.ubicacionLon;
    gpsActual.precisionMetros = dto.precisionMetros ?? null;
    gpsActual.velocidadKmh = dto.velocidadKmh ?? null;
    gpsActual.timestampGps = new Date();

    await this.gpsRepository.save(gpsActual);
    return { status: 'success', message: 'Ubicación actualizada' };
  }

  // Lógica core para disparar alertas por proximidad
  async triggerProximityAlert(evento: EventoAlerta, sensorLat: number, sensorLon: number, radiusMeters: number = 1500) {
    // 1. Obtener ubicaciones y calcular distancia Haversine
    // NOTA: Para simplicidad en este prototipo usaremos cálculo de Node (SOLID). En prod: PostGIS.
    
    const maxDate = new Date();
    maxDate.setMinutes(maxDate.getMinutes() - 120); // Aumentado a 120 min para facilitar pruebas

    const activeDevices = await this.gpsRepository.createQueryBuilder('gps')
      .leftJoinAndSelect('gps.dispositivo', 'dispositivo')
      .where('dispositivo.estado = :estado', { estado: DispositivoEstado.ACTIVO })
      .andWhere('gps.timestamp_gps >= :date', { date: maxDate })
      .getMany();

    let notificados = 0;

    for (const gps of activeDevices) {
      const distance = this.calculateHaversine(sensorLat, sensorLon, gps.ubicacionLat, gps.ubicacionLon);
      
      this.logger.debug(`Comprobando dispositivo ${gps.dispositivoId}: Distancia = ${Math.round(distance)}m (Radio = ${radiusMeters}m)`);

      if (distance <= radiusMeters) {
        this.logger.log(`🎯 Dispositivo dentro de rango! Enviando Push a ${gps.dispositivoId}`);
        // Enviar Push (Firebase)
        const message = "🚨 ¡INUNDACIÓN! Riesgo crítico detectado cerca de tu ubicación. Evita la zona.";
        
        const payload = {
          notification: {
            title: '🚨 Alerta SIAT-CD',
            body: message,
          },
          data: {
            lat: sensorLat.toString(),
            lon: sensorLon.toString(),
            type: 'PROXIMITY_ALERT',
            sensorId: evento.sensorId,
          },
          // Configuración crítica para Android: muestra el pop-up (Heads-up)
          android: {
            priority: 'high' as const,
            notification: {
              channelId: 'high_importance_channel',
              priority: 'high' as const,
              sound: 'default',
              defaultVibrateTimings: true,
            },
          },
          // Configuración para iOS
          apns: {
            payload: {
              aps: {
                sound: 'default',
                badge: 1,
              },
            },
          },
          token: gps.dispositivo.fcmToken,
        };

        const nuevaNotificacion = this.notificacionRepository.create({
          eventoAlertaId: evento.id,
          dispositivoId: gps.dispositivoId,
          gpsUsuarioLat: gps.ubicacionLat,
          gpsUsuarioLon: gps.ubicacionLon,
          distanciaAlDesbordeM: Math.round(distance),
          fcmToken: gps.dispositivo.fcmToken,
          mensajeEnviado: message,
          estadoEnvio: EstadoEnvio.PENDIENTE
        });

        // Guardamos el intento primero
        const savedNotif = await this.notificacionRepository.save(nuevaNotificacion);

        try {
          await this.firebaseProvider.messaging.send(payload);
          // Si éxito, actualizamos
          await this.notificacionRepository.update(savedNotif.id, { estadoEnvio: EstadoEnvio.ENVIADA });
          
          await this.dispRepository.update(gps.dispositivoId, {
            totalAlertasRecibidas: () => 'total_alertas_recibidas + 1',
            fechaUltimaAlerta: new Date(),
          });

          notificados++;
        } catch (err) {
          this.logger.error(`Error enviando push a ${gps.dispositivo.fcmToken}`, err);
          await this.notificacionRepository.update(savedNotif.id, { 
            estadoEnvio: EstadoEnvio.FALLIDA,
            motivoFallo: err.message
          });
        }
      }
    }
    this.logger.log(`Alerta de proximidad disparada. Enviada a ${notificados} dispositivos.`);
  }

  // CU11: Consultar Estadísticas de Dispositivos Suscritos
  async getStatsSummary() {
    const total = await this.dispRepository.count();
    const activos = await this.dispRepository.count({ where: { estado: DispositivoEstado.ACTIVO } });
    
    // Notificaciones de las últimas 24h
    const ayer = new Date();
    ayer.setHours(ayer.getHours() - 24);
    
    const [enviadas, totalEnviadas] = await this.notificacionRepository.findAndCount({
      where: { timestampEnvio: MoreThanOrEqual(ayer) }
    });

    const exitosas = enviadas.filter(n => n.estadoEnvio === EstadoEnvio.ENVIADA).length;
    const tasaEntrega = totalEnviadas > 0 ? (exitosas / totalEnviadas) * 100 : 100;

    return {
      totalDispositivos: total,
      dispositivosActivos: activos,
      alertasEnviadas24h: totalEnviadas,
      tasaEntrega: parseFloat(tasaEntrega.toFixed(1)),
    };
  }

  async getActivityStats() {
    // Agrupar GPS updates por hora en las últimas 24h
    const ayer = new Date();
    ayer.setHours(ayer.getHours() - 24);

    const result = await this.gpsRepository.createQueryBuilder('gps')
      .select('EXTRACT(HOUR FROM gps.timestamp_gps)', 'hour')
      .addSelect('COUNT(*)', 'count')
      .where('gps.timestamp_gps >= :date', { date: ayer })
      .groupBy('hour')
      .orderBy('hour', 'ASC')
      .getRawMany();

    return result.map(r => ({
      hora: `${r.hour}:00`,
      usuarios: parseInt(r.count)
    }));
  }

  async getCoverageAuditory(page: number = 1, limit: number = 10, sensorId?: string) {
    const query = this.notificacionRepository.createQueryBuilder('notif')
      .leftJoinAndSelect('notif.eventoAlerta', 'evento')
      .leftJoinAndSelect('evento.sensor', 'sensor')
      .orderBy('notif.timestampEnvio', 'DESC')
      .take(limit)
      .skip((page - 1) * limit);

    if (sensorId) {
      query.andWhere('sensor.id = :sensorId', { sensorId });
    }

    const [data, total] = await query.getManyAndCount();
    return { data, total, page, limit };
  }

  async getInactiveDevices(days: number = 30) {
    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() - days);

    return this.dispRepository.createQueryBuilder('disp')
      .leftJoinAndSelect('ubicaciones_gps_actual', 'gps', 'gps.dispositivo_id = disp.id')
      .where('disp.estado = :estado', { estado: DispositivoEstado.ACTIVO })
      .andWhere('(gps.timestamp_gps < :date OR (gps.timestamp_gps IS NULL AND disp.fecha_suscripcion < :date))', { date: limitDate })
      .getMany();
  }

  async getInactiveDevicesCsv(days: number = 30) {
    const devices = await this.getInactiveDevices(days);
    const header = 'ID,FCM_TOKEN,FECHA_SUSCRIPCION,ALERTAS_RECIBIDAS\n';
    const rows = devices.map(d => 
      `${d.id},${d.fcmToken},${d.fechaSuscripcion.toISOString()},${d.totalAlertasRecibidas}`
    ).join('\n');
    return header + rows;
  }

  async getSubscribersWithLocations() {
    return this.dispRepository.find({
      where: { estado: DispositivoEstado.ACTIVO },
      relations: ['gps'],
      order: { gps: { timestampGps: 'DESC' } }
    });
  }

  // Principio SRP: Mantener el cálculo matemático separado
  private calculateHaversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Metros
    const toRad = Math.PI / 180;
    const phi1 = lat1 * toRad;
    const phi2 = lat2 * toRad;
    const deltaPhi = (lat2 - lat1) * toRad;
    const deltaLambda = (lon2 - lon1) * toRad;

    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
      Math.cos(phi1) * Math.cos(phi2) *
      Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; 
  }
}
