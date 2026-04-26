import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// Modules
import { SensorsModule } from './modules/sensors/sensors.module';
import { AuthModule } from './modules/auth/auth.module';
import { LecturasModule } from './modules/lecturas/lecturas.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { LogsModule } from './modules/logs/logs.module';

// Entities
import { Sensor } from './modules/sensors/entities/sensor.entity';
import { LecturaSensores } from './modules/lecturas/entities/lectura-sensor.entity';
import { UsuarioAdmin } from './modules/auth/entities/usuario-admin.entity';
import { LogEventoAdmin } from './modules/logs/entities/log-evento-admin.entity';
import { DispositivoSuscrito } from './modules/notifications/entities/dispositivo-suscrito.entity';
import { UbicacionGpsActual } from './modules/notifications/entities/ubicacion-gps-actual.entity';
import { EventoAlerta } from './modules/lecturas/entities/evento-alerta.entity';
import { NotificacionEnviada } from './modules/notifications/entities/notificacion-enviada.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    SensorsModule,
    AuthModule,
    LecturasModule,
    NotificationsModule,
    LogsModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DATABASE_HOST'),
        port: configService.get<number>('DATABASE_PORT'),
        username: configService.get<string>('DATABASE_USER'),
        password: configService.get<string>('DATABASE_PASSWORD'),
        database: configService.get<string>('DATABASE_NAME'),
        entities: [
          Sensor,
          LecturaSensores,
          UsuarioAdmin,
          LogEventoAdmin,
          DispositivoSuscrito,
          UbicacionGpsActual,
          EventoAlerta,
          NotificacionEnviada,
        ],
        synchronize: true, // Nota: Solo para desarrollo (Primer Parcial)
        ssl: configService.get<string>('DATABASE_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      }),
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
