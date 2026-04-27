import { PartialType } from '@nestjs/mapped-types';
import { CreateAdminUserDto } from './create-admin-user.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { UserStatus } from '../entities/usuario-admin.entity';

export class UpdateAdminUserDto extends PartialType(CreateAdminUserDto) {
  @IsOptional()
  @IsEnum(UserStatus, { message: 'El estado no es válido' })
  estado?: UserStatus;
}
