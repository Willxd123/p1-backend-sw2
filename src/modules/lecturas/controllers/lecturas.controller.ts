import { Controller, Get, Param, Query } from '@nestjs/common';
import { LecturasService } from '../services/lecturas.service';

@Controller('lecturas')
export class LecturasController {
  constructor(private readonly lecturasService: LecturasService) {}

  @Get('historico/:sensorId')
  getHistorical(
    @Param('sensorId') sensorId: string,
    @Query('hours') hours: number,
  ) {
    return this.lecturasService.getHistorical(sensorId, hours);
  }

  @Get('prediccion/:sensorId')
  getPrediction(@Param('sensorId') sensorId: string) {
    return this.lecturasService.predictOverflow(sensorId);
  }

  @Get('alertas')
  getAllAlerts(@Query('page') page: number = 1, @Query('limit') limit: number = 50) {
    return this.lecturasService.getAllAlerts(page, limit);
  }

  @Get('historico/:sensorId/last')
  getLastReading(@Param('sensorId') sensorId: string) {
    return this.lecturasService.getLastReading(sensorId);
  }
}
