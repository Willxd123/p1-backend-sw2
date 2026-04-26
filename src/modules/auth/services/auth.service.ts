import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuarioAdmin } from '../entities/usuario-admin.entity';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UsuarioAdmin)
    private userRepository: Repository<UsuarioAdmin>,
    private jwtService: JwtService,
  ) {}

  async validateUser(loginDto: LoginDto): Promise<any> {
    const { email, password } = loginDto;
    const user = await this.userRepository.findOne({ where: { email } });

    if (user && (await bcrypt.compare(password, user.contrasenaHash))) {
      const { contrasenaHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, rol: user.rol };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        nombreCompleto: user.nombreCompleto,
        rol: user.rol,
      },
    };
  }

  // Método para crear un usuario inicial (para pruebas)
  async createInitialAdmin() {
    const existing = await this.userRepository.findOne({ where: { email: 'admin@siat.com' } });
    if (!existing) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const user = this.userRepository.create({
        email: 'admin@siat.com',
        contrasenaHash: hashedPassword,
        nombreCompleto: 'Administrador Sistema',
        rol: 'admin' as any,
      });
      await this.userRepository.save(user);
    }
  }
}
