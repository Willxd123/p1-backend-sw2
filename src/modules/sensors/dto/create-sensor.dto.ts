import { IsString, IsNotEmpty, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSensorDto {
  @ApiProperty({ description: 'ID Único del dispositivo ESP32', example: 'ESP32_ANILLO1_CALLE5' })
  @IsString()
  @IsNotEmpty()
  id_unico: string;

  @ApiProperty({ description: 'Nombre descriptivo del canal de drenaje', example: 'Anillo 1 entre Calle 5-6' })
  @IsString()
  @IsNotEmpty()
  nombre_canal: string;

  @ApiProperty({ description: 'Ubicación Latitud', example: -17.8067 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  ubicacion_lat: number;

  @ApiProperty({ description: 'Ubicación Longitud', example: -63.1895 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  ubicacion_lon: number;

  @ApiProperty({ description: 'Umbral de nivel para estado normal (%)', example: 60, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  umbral_normal_pct?: number;

  @ApiProperty({ description: 'Umbral de nivel para estado de alerta (%)', example: 80, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  umbral_alerta_pct?: number;
}
