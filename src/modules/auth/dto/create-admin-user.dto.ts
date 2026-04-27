import { IsEmail, IsNotEmpty, IsEnum, MinLength, IsOptional } from 'class-validator';
import { UserRole, UserStatus } from '../entities/usuario-admin.entity';

export class CreateAdminUserDto {
  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  @IsNotEmpty({ message: 'El correo es obligatorio' })
  email: string;

  @IsNotEmpty({ message: 'La contraseña es obligatoria' })
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  nombreCompleto: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'El rol no es válido' })
  rol?: UserRole;

  @IsOptional()
  @IsEnum(UserStatus, { message: 'El estado no es válido' })
  estado?: UserStatus;
}
