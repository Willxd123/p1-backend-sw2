import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { DispositivoSuscrito } from './dispositivo-suscrito.entity';

@Entity('ubicaciones_gps_actual')
export class UbicacionGpsActual {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => DispositivoSuscrito, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dispositivo_id' })
  dispositivo: DispositivoSuscrito;

  @Column({ name: 'dispositivo_id' })
  dispositivoId: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, name: 'ubicacion_lat' })
  ubicacionLat: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, name: 'ubicacion_lon' })
  ubicacionLon: number;

  @Column({ type: 'float', name: 'precision_metros', nullable: true })
  precisionMetros: number | null;

  @Column({ type: 'timestamp', name: 'timestamp_gps' })
  timestampGps: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true, name: 'velocidad_kmh' })
  velocidadKmh: number | null;
}
