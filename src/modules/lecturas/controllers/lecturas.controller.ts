import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { LecturasService } from '../services/lecturas.service';
import { EventoAlertaExportService } from '../services/evento-alerta-export.service';

@Controller('lecturas')
export class LecturasController {
  constructor(
    private readonly lecturasService: LecturasService,
    private readonly exportService: EventoAlertaExportService,
  ) {}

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
  getAllAlerts(
    @Query('page') page: number = 1, 
    @Query('limit') limit: number = 50,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('sensorId') sensorId?: string,
    @Query('tipoEvento') tipoEvento?: string,
    @Query('estadoEnvio') estadoEnvio?: string,
    @Query('estado') estado?: string,
    @Query('searchText') searchText?: string,
  ) {
    return this.lecturasService.getAllAlerts(page, limit, {
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      sensorId,
      tipoEvento,
      estadoEnvio,
      estado,
      searchText,
    });
  }

  @Get('exportar')
  async exportAlerts(
    @Res() res: Response,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('sensorId') sensorId?: string,
    @Query('tipoEvento') tipoEvento?: string,
    @Query('estadoEnvio') estadoEnvio?: string,
    @Query('estado') estado?: string,
    @Query('searchText') searchText?: string,
  ) {
    const { data } = await this.lecturasService.getAllAlerts(1, 10000, {
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      sensorId,
      tipoEvento,
      estadoEnvio,
      estado,
      searchText,
    });
    return this.exportService.exportToExcel(res, data);
  }

  @Get('historico/:sensorId/last')
  getLastReading(@Param('sensorId') sensorId: string) {
    return this.lecturasService.getLastReading(sensorId);
  }
}
