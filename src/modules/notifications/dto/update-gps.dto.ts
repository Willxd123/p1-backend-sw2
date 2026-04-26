import { IsString, IsNotEmpty, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateGpsDto {
  @ApiProperty({ description: 'FCM Token único del dispositivo móvil' })
  @IsString()
  @IsNotEmpty()
  fcmToken: string;

  @ApiProperty()
  @IsNumber()
  @Min(-90)
  @Max(90)
  ubicacionLat: number;

  @ApiProperty()
  @IsNumber()
  @Min(-180)
  @Max(180)
  ubicacionLon: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  precisionMetros?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  velocidadKmh?: number;
}
