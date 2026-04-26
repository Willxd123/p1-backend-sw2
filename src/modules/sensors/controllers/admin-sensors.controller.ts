import { Controller, Post, Body, UseGuards, Put, Param, Delete, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { SensorsService } from '../services/sensors.service';
import { CreateSensorDto } from '../dto/create-sensor.dto';

@ApiTags('Admin - Sensores')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('admin/sensores')
export class AdminSensorsController {
  constructor(private readonly sensorsService: SensorsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear nuevo sensor (CU10)' })
  create(@Body() dto: CreateSensorDto) {
    return this.sensorsService.create(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Actualizar datos de un sensor' })
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.sensorsService.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un sensor' })
  remove(@Param('id') id: string) {
    return this.sensorsService.remove(id);
  }

  @Get(':id/umbrales')
  @ApiOperation({ summary: 'Obtener umbrales actuales de un sensor (CU9)' })
  getUmbrales(@Param('id') id: string) {
    return this.sensorsService.findOne(id);
  }

  @Put(':id/umbrales')
  @ApiOperation({ summary: 'Configurar umbrales de riesgo (CU9)' })
  updateUmbrales(
    @Param('id') id: string,
    @Body('umbral_normal_pct') normal: number,
    @Body('umbral_alerta_pct') alerta: number,
  ) {
    return this.sensorsService.updateUmbrales(id, normal, alerta);
  }

  @Post('bomba/:action')
  @ApiOperation({ summary: 'Encender/Apagar bomba de la maqueta (CU8)' })
  controlBomba(@Param('action') action: 'on' | 'off') {
    return this.sensorsService.controlBomba(action);
  }
}
