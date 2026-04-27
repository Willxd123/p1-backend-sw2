import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne } from 'typeorm';
import { UbicacionGpsActual } from './ubicacion-gps-actual.entity';

export enum DispositivoEstado {
  ACTIVO = 'activo',
  INACTIVO = 'inactivo',
}

@Entity('dispositivos_suscritos')
export class DispositivoSuscrito {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'fcm_token', unique: true, length: 500 })
  fcmToken: string;

  @Column({
    type: 'enum',
    enum: DispositivoEstado,
    default: DispositivoEstado.ACTIVO,
  })
  estado: DispositivoEstado;

  @CreateDateColumn({ type: 'timestamp', name: 'fecha_suscripcion' })
  fechaSuscripcion: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'fecha_ultima_alerta' })
  fechaUltimaAlerta: Date;

  @Column({ name: 'total_alertas_recibidas', default: 0 })
  totalAlertasRecibidas: number;

  @OneToOne(() => UbicacionGpsActual, (gps) => gps.dispositivo)
  gps: UbicacionGpsActual;
}
