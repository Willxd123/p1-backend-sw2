import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './services/auth.service';
import { AdminUserService } from './services/admin-user.service';
import { AuthController } from './controllers/auth.controller';
import { AdminUserController } from './controllers/admin-user.controller';
import { UsuarioAdmin } from './entities/usuario-admin.entity';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([UsuarioAdmin]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'secret',
        signOptions: { expiresIn: '24h' },
      }),
    }),
  ],
  providers: [AuthService, AdminUserService, JwtStrategy],
  controllers: [AuthController, AdminUserController],
  exports: [AuthService, AdminUserService],
})
export class AuthModule {}
