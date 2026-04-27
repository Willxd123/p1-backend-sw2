import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UsuarioAdmin } from '../entities/usuario-admin.entity';
import { CreateAdminUserDto } from '../dto/create-admin-user.dto';
import { UpdateAdminUserDto } from '../dto/update-admin-user.dto';

@Injectable()
export class AdminUserService {
  constructor(
    @InjectRepository(UsuarioAdmin)
    private userRepository: Repository<UsuarioAdmin>,
  ) {}

  async findAll(): Promise<UsuarioAdmin[]> {
    return this.userRepository.find({
      order: { fechaCreacion: 'DESC' },
      select: ['id', 'email', 'nombreCompleto', 'rol', 'estado', 'fechaCreacion', 'fechaUltimoLogin'],
    });
  }

  async findOne(id: string): Promise<UsuarioAdmin> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return user;
  }

  async create(createDto: CreateAdminUserDto): Promise<UsuarioAdmin> {
    const { email, password, ...rest } = createDto;

    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('El correo ya está registrado');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      ...rest,
      email,
      contrasenaHash: hashedPassword,
    });

    const saved = await this.userRepository.save(user);
    const { contrasenaHash, ...result } = saved;
    return result as UsuarioAdmin;
  }

  async update(id: string, updateDto: UpdateAdminUserDto): Promise<UsuarioAdmin> {
    const user = await this.findOne(id);
    const { password, ...rest } = updateDto;

    if (password) {
      user.contrasenaHash = await bcrypt.hash(password, 10);
    }

    Object.assign(user, rest);
    const saved = await this.userRepository.save(user);
    const { contrasenaHash, ...result } = saved;
    return result as UsuarioAdmin;
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
  }
}
