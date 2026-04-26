import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { EventoAlerta } from '../../lecturas/entities/evento-alerta.entity';
import { DispositivoSuscrito } from './dispositivo-suscrito.entity';

export enum EstadoEnvio {
  ENVIADA = 'enviada',
  PENDIENTE = 'pendiente',
  FALLIDA = 'fallida',
}

@Entity('notificaciones_enviadas')
export class NotificacionEnviada {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => EventoAlerta)
  @JoinColumn({ name: 'evento_alerta_id' })
  eventoAlerta: EventoAlerta;

  @Column({ name: 'evento_alerta_id' })
  eventoAlertaId: string;

  @ManyToOne(() => DispositivoSuscrito)
  @JoinColumn({ name: 'dispositivo_id' })
  dispositivo: DispositivoSuscrito;

  @Column({ name: 'dispositivo_id' })
  dispositivoId: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'gps_usuario_lat' })
  gpsUsuarioLat: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'gps_usuario_lon' })
  gpsUsuarioLon: number;

  @Column({ name: 'distancia_al_desborde_m' })
  distanciaAlDesbordeM: number;

  @Column({ name: 'fcm_token', length: 500 })
  fcmToken: string;

  @CreateDateColumn({ type: 'timestamp', name: 'timestamp_envio' })
  timestampEnvio: Date;

  @Column({
    type: 'enum',
    enum: EstadoEnvio,
    default: EstadoEnvio.PENDIENTE,
    name: 'estado_envio',
  })
  estadoEnvio: EstadoEnvio;

  @Column({ type: 'text', name: 'mensaje_enviado' })
  mensajeEnviado: string;

  @Column({ type: 'text', nullable: true, name: 'motivo_fallo' })
  motivoFallo: string;

  @Column({ name: 'intentos_reenvio', default: 0 })
  intentosReenvio: number;
}
