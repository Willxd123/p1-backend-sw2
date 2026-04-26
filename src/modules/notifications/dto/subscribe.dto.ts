import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubscribeDto {
  @ApiProperty({ description: 'FCM Token único del dispositivo móvil' })
  @IsString()
  @IsNotEmpty()
  fcmToken: string;
}
