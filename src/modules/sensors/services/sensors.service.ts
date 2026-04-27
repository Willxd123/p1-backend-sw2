import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as mqtt from 'mqtt';
import { Sensor, EstadoConexion } from '../entities/sensor.entity';
import { LecturaSensores, EstadoRiesgo } from '../../lecturas/entities/lectura-sensor.entity';
import { EventoAlerta, TipoEvento, EventoEstado } from '../../lecturas/entities/evento-alerta.entity';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { EventoAlertaService } from '../../lecturas/services/evento_alerta.service';
import { CreateSensorDto } from '../dto/create-sensor.dto';
import { TelemetryGateway } from '../../lecturas/gateways/telemetry.gateway';

@Injectable()
export class SensorsService implements OnModuleInit {
  private mqttClient: mqtt.MqttClient;
  private readonly logger = new Logger(SensorsService.name);

  constructor(
    @InjectRepository(Sensor)
    private sensorRepository: Repository<Sensor>,
    @InjectRepository(LecturaSensores)
    private lecturaRepository: Repository<LecturaSensores>,
    private telemetryGateway: TelemetryGateway,
    private eventoAlertaService: EventoAlertaService,
  ) {}

  onModuleInit() {
    this.initMqtt();
  }

  private initMqtt() {
    // En un entorno real, estos valores vendrían de ConfigService
    const mqttUrl = process.env.MQTT_URL || 'mqtt://broker.hivemq.com';
    this.mqttClient = mqtt.connect(mqttUrl);

    this.mqttClient.on('connect', () => {
      this.logger.log('Connected to MQTT broker');
      this.mqttClient.subscribe('/canales/+/nivel');
    });

    this.mqttClient.on('message', async (topic, payload) => {
      this.handleMqttMessage(topic, payload.toString());
    });
  }

  private async handleMqttMessage(topic: string, message: string) {
    try {
      const topicParts = topic.split('/');
      const sensorIdUnico = topicParts[2]; // /canales/{ID}/nivel
      const data = JSON.parse(message);

      const sensor = await this.sensorRepository.findOne({ where: { idUnico: sensorIdUnico } });

      if (sensor) {
        await this.processReading(sensor, data.nivel_cm, data.capacidad_pct);
      } else {
        this.logger.warn(`Received message for unknown sensor: ${sensorIdUnico}`);
      }
    } catch (error) {
      this.logger.error('Error handling MQTT message', error);
    }
  }

  private async processReading(sensor: Sensor, nivelCm: number, capacidadPct: number) {
    const estadoRiesgo = this.calculateEstadoRiesgo(capacidadPct, sensor.umbralNormalPct, sensor.umbralAlertaPct);

    // Crear lectura
    const lectura = this.lecturaRepository.create({
      sensor,
      sensorId: sensor.id,
      nivelCm,
      capacidadPct,
      estadoRiesgo,
      timestampLectura: new Date(),
    });

    await this.lecturaRepository.save(lectura);
    
    // Gestión de transiciones de alertas delegada al EventoAlertaService
    await this.eventoAlertaService.procesarTransiciones(sensor, capacidadPct, estadoRiesgo);

    // Actualizar estado del sensor
    await this.sensorRepository.update(sensor.id, {
      estadoConexion: EstadoConexion.CONECTADO,
      ultimaLecturaTimestamp: new Date(),
      fechaUltimaConexion: new Date(),
    });

    // 3. Emitir por WebSockets para el Frontend (Tiempo Real)
    this.telemetryGateway.broadcastReading({
      sensorId: sensor.id, // Añadido para que PredictionModal pueda comparar correctamente
      sensorIdUnico: sensor.idUnico,
      nivelCm,
      capacidadPct,
      estadoRiesgo,
      timestamp: new Date()
    });

    this.logger.log(`Lectura procesada para ${sensor.idUnico}: ${capacidadPct}% (${estadoRiesgo})`);
  }

  private calculateEstadoRiesgo(capacidad: number, normal: number, alerta: number): EstadoRiesgo {
    if (capacidad < normal) return EstadoRiesgo.NORMAL;
    if (capacidad < alerta) return EstadoRiesgo.ALERTA;
    return EstadoRiesgo.PELIGRO;
  }


  // CU10: Registrar Nuevo Sensor
  async create(dto: CreateSensorDto) {
    const token = 'sk_test_' + Math.random().toString(36).substring(2, 10);
    
    const sensor = this.sensorRepository.create({
      idUnico: dto.id_unico,
      nombreCanal: dto.nombre_canal,
      ubicacionLat: dto.ubicacion_lat,
      ubicacionLon: dto.ubicacion_lon,
      umbralNormalPct: dto.umbral_normal_pct ?? 60,
      umbralAlertaPct: dto.umbral_alerta_pct ?? 80,
      tokenAutenticacion: token,
      estadoConexion: EstadoConexion.PENDIENTE,
    });

    const savedSensor = await this.sensorRepository.save(sensor);

    return {
      status: 'success',
      data: {
        id: savedSensor.id,
        id_unico: savedSensor.idUnico,
        nombre_canal: savedSensor.nombreCanal,
        estado_conexion: savedSensor.estadoConexion,
        token_autenticacion: savedSensor.tokenAutenticacion,
        instrucciones: 'Configure el ESP32 con el token proporcionado'
      }
    };
  }

  async findAll(): Promise<Sensor[]> {
    return this.sensorRepository.find();
  }

  async findOne(id: string): Promise<Sensor | null> {
    return this.sensorRepository.findOne({ where: { id } });
  }

  // Actualizar sensor (CU10)
  async update(id: string, updateDto: any) {
    await this.sensorRepository.update(id, {
      nombreCanal: updateDto.nombre_canal,
      ubicacionLat: updateDto.ubicacion_lat,
      ubicacionLon: updateDto.ubicacion_lon,
      umbralNormalPct: updateDto.umbral_normal_pct,
      umbralAlertaPct: updateDto.umbral_alerta_pct,
    });
    return this.findOne(id);
  }

  // Eliminar sensor (Soft delete)
  async remove(id: string) {
    await this.sensorRepository.softDelete(id);
    return {
      status: 'success',
      message: 'Sensor eliminado exitosamente (lógicamente)',
    };
  }

  // CU9: Configurar Umbrales
  async updateUmbrales(id: string, normal: number, alerta: number) {
    await this.sensorRepository.update(id, {
      umbralNormalPct: normal,
      umbralAlertaPct: alerta,
    });
    return this.findOne(id);
  }

  // CU8: Controlar Bomba
  async controlBomba(action: 'on' | 'off') {
    this.mqttClient.publish('/bomba/control', JSON.stringify({ action }));
    this.logger.log(`Bomba control command sent: ${action}`);
    return { success: true, action };
  }
}
