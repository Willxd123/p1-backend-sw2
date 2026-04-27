import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export enum EstadoConexion {
  CONECTADO = 'conectado',
  DESCONECTADO = 'desconectado',
  PENDIENTE = 'pendiente',
}

@Entity('sensores')
export class Sensor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'id_unico', unique: true })
  idUnico: string;

  @Column({ name: 'nombre_canal' })
  nombreCanal: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'ubicacion_lat' })
  ubicacionLat: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'ubicacion_lon' })
  ubicacionLon: number;

  @Column({ name: 'umbral_normal_pct', default: 60 })
  umbralNormalPct: number;

  @Column({ name: 'umbral_alerta_pct', default: 80 })
  umbralAlertaPct: number;

  @Column({
    type: 'enum',
    enum: EstadoConexion,
    default: EstadoConexion.PENDIENTE,
    name: 'estado_conexion',
  })
  estadoConexion: EstadoConexion;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'ultima_lectura_timestamp',
  })
  ultimaLecturaTimestamp: Date;

  @Column({ name: 'token_autenticacion', unique: true })
  tokenAutenticacion: string;

  @CreateDateColumn({ name: 'fecha_registro' })
  fechaRegistro: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'fecha_ultima_conexion' })
  fechaUltimaConexion: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
