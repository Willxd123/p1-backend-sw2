import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Sensor } from '../../sensors/entities/sensor.entity';

export enum EstadoRiesgo {
  NORMAL = 'normal',
  ALERTA = 'alerta',
  PELIGRO = 'peligro',
}

@Entity('lecturas_sensores')
@Index(['sensor', 'timestampLectura'])
export class LecturaSensores {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @ManyToOne(() => Sensor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sensor_id' })
  sensor: Sensor;

  @Column({ name: 'sensor_id' })
  sensorId: string;

  @Column({ type: 'decimal', precision: 6, scale: 2, name: 'nivel_cm' })
  nivelCm: number;

  @Column({ name: 'capacidad_pct' })
  capacidadPct: number;

  @Column({
    type: 'enum',
    enum: EstadoRiesgo,
    name: 'estado_riesgo',
  })
  estadoRiesgo: EstadoRiesgo;

  @CreateDateColumn({ type: 'timestamp', name: 'timestamp_lectura' })
  timestampLectura: Date;

  @Column({
    type: 'decimal',
    precision: 8,
    scale: 4,
    name: 'velocidad_ascenso_cms',
    nullable: true,
  })
  velocidadAscensoCms: number;

  @Column({ name: 'tiempo_estimado_desborde_min', nullable: true })
  tiempoEstimadoDesbordeMin: number;
}
