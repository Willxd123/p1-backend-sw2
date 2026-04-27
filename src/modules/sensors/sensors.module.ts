import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SensorsService } from './services/sensors.service';
import { SensorsController } from './controllers/sensors.controller';
import { AdminSensorsController } from './controllers/admin-sensors.controller';
import { Sensor } from './entities/sensor.entity';
import { LecturaSensores } from '../lecturas/entities/lectura-sensor.entity';
import { EventoAlerta } from '../lecturas/entities/evento-alerta.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { LecturasModule } from '../lecturas/lecturas.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sensor, LecturaSensores, EventoAlerta]),
    NotificationsModule,
    LecturasModule,
    AuthModule,
  ],
  controllers: [SensorsController, AdminSensorsController],
  providers: [SensorsService],
  exports: [SensorsService],
})
export class SensorsModule {}
