import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { NotificationsService } from '../services/notifications.service';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('Admin - Estadísticas de Suscriptores')
@Controller('admin/notifications')
@UseGuards(AuthGuard('jwt'))
export class AdminNotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Obtener resumen de estadísticas (CU11)' })
  getStats() {
    return this.notificationsService.getStatsSummary();
  }

  @Get('activity')
  @ApiOperation({ summary: 'Obtener actividad de usuarios por hora (CU11)' })
  getActivity() {
    return this.notificationsService.getActivityStats();
  }

  @Get('coverage')
  @ApiOperation({ summary: 'Auditoría de cobertura de alertas (CU11)' })
  getCoverage(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sensorId') sensorId?: string,
  ) {
    return this.notificationsService.getCoverageAuditory(Number(page), Number(limit), sensorId);
  }

  @Get('inactive-devices')
  @ApiOperation({ summary: 'Listar dispositivos inactivos > 30 días (CU11)' })
  getInactive(@Query('days') days: number = 30) {
    return this.notificationsService.getInactiveDevices(Number(days));
  }

  @Get('export-inactive')
  @ApiOperation({ summary: 'Exportar CSV de dispositivos inactivos (CU11)' })
  async exportInactive(@Query('days') days: number = 30) {
    const csv = await this.notificationsService.getInactiveDevicesCsv(Number(days));
    return csv; // Servido como string para que el front lo descargue directamente
  }

  @Get('subscribers')
  @ApiOperation({ summary: 'Listado de suscriptores con ubicación actual (CU6)' })
  getSubscribers() {
    return this.notificationsService.getSubscribersWithLocations();
  }
}
