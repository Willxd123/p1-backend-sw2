import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { NotificationsService } from '../services/notifications.service';
import { SubscribeDto } from '../dto/subscribe.dto';
import { UpdateGpsDto } from '../dto/update-gps.dto';

@ApiTags('Notificaciones y GPS')
@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('subscribe')
  @ApiOperation({ summary: 'Suscribirse para recibir alertas (CU5)' })
  @ApiResponse({ status: 201, description: 'Suscripción exitosa' })
  subscribe(@Body() dto: SubscribeDto) {
    return this.notificationsService.subscribe(dto);
  }

  @Post('unsubscribe')
  @ApiOperation({ summary: 'Desuscribirse de alertas' })
  @HttpCode(HttpStatus.OK)
  unsubscribe(@Body() dto: SubscribeDto) {
    return this.notificationsService.unsubscribe(dto);
  }

  @Post('gps')
  @ApiOperation({ summary: 'Actualizar ubicación GPS en tiempo real (CU6)' })
  @HttpCode(HttpStatus.OK)
  updateGps(@Body() dto: UpdateGpsDto) {
    return this.notificationsService.updateGps(dto);
  }
}
