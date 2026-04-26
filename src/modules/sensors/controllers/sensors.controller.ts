import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SensorsService } from '../services/sensors.service';
import { LecturasService } from '../../lecturas/services/lecturas.service';

@ApiTags('Público - Sensores')
@Controller('sensores')
export class SensorsController {
  constructor(
    private readonly sensorsService: SensorsService,
    private readonly lecturasService: LecturasService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los sensores' })
  findAll() {
    return this.sensorsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalles de un sensor específico' })
  findOne(@Param('id') id: string) {
    return this.sensorsService.findOne(id);
  }

  @Get(':id/prediccion')
  @ApiOperation({ summary: 'Obtener predicción de desborde para un sensor (CU7)' })
  getPrediction(@Param('id') id: string) {
    return this.lecturasService.predictOverflow(id);
  }
}
