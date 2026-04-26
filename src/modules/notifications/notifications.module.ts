import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DispositivoSuscrito } from './entities/dispositivo-suscrito.entity';
import { UbicacionGpsActual } from './entities/ubicacion-gps-actual.entity';
import { NotificacionEnviada } from './entities/notificacion-enviada.entity';
import { EventoAlerta } from '../lecturas/entities/evento-alerta.entity';
import { FirebaseProvider } from './providers/firebase.provider';
import { NotificationsService } from './services/notifications.service';
import { NotificationsController } from './controllers/notifications.controller';
import { AdminNotificationsController } from './controllers/admin-notifications.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DispositivoSuscrito,
      UbicacionGpsActual,
      NotificacionEnviada,
      EventoAlerta,
    ]),
  ],
  providers: [FirebaseProvider, NotificationsService],
  controllers: [NotificationsController, AdminNotificationsController],
  exports: [NotificationsService],
})
export class NotificationsModule {}
