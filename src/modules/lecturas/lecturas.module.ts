import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LecturasService } from './services/lecturas.service';
import { LecturasController } from './controllers/lecturas.controller';
import { LecturaSensores } from './entities/lectura-sensor.entity';
import { Sensor } from '../sensors/entities/sensor.entity';
import { EventoAlerta } from './entities/evento-alerta.entity';
import { TelemetryGateway } from './gateways/telemetry.gateway';
import { EventoAlertaService } from './services/evento_alerta.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventoAlertaExportService } from './services/evento-alerta-export.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([LecturaSensores, Sensor, EventoAlerta]),
    NotificationsModule
  ],
  controllers: [LecturasController],
  providers: [LecturasService, TelemetryGateway, EventoAlertaService, EventoAlertaExportService],
  exports: [LecturasService, TelemetryGateway, EventoAlertaService, EventoAlertaExportService],
})
export class LecturasModule {}
