import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Sensor } from '../../sensors/entities/sensor.entity';

export enum TipoEvento {
  ALERTA_AMARILLA = 'alerta_amarilla',
  ALERTA_ROJA = 'alerta_roja',
  PREDICCION_CRITICA = 'prediccion_critica',
  RESOLUCION = 'resolucion',
}

export enum EventoEstado {
  ACTIVO = 'activo',
  RESUELTO = 'resuelto',
}

@Entity('eventos_alertas')
export class EventoAlerta {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @ManyToOne(() => Sensor)
  @JoinColumn({ name: 'sensor_id' })
  sensor: Sensor;

  @Column({ name: 'sensor_id' })
  sensorId: string;

  @Column({
    type: 'enum',
    enum: TipoEvento,
    name: 'tipo_evento',
  })
  tipoEvento: TipoEvento;

  @Column({ name: 'nivel_alcanzado_pct' })
  nivelAlcanzadoPct: number;

  @CreateDateColumn({ type: 'timestamp', name: 'timestamp_inicio' })
  timestampInicio: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'timestamp_fin' })
  timestampFin: Date;

  @Column({ name: 'duracion_minutos', nullable: true })
  duracionMinutos: number;

  @Column({
    type: 'enum',
    enum: EventoEstado,
    default: EventoEstado.ACTIVO,
  })
  estado: EventoEstado;
}
