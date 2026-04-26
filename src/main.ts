import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Prefijo global para la API
  app.setGlobalPrefix('api');

  // Habilitar validación global de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Habilitar CORS para el frontend
  app.enableCors();

  // Configuración de Swagger
  const config = new DocumentBuilder()
    .setTitle('SIAT-CD API')
    .setDescription('API para el Sistema IoT de Monitoreo y Alerta Temprana de Canales de Drenaje')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app as any, config);
  SwaggerModule.setup('api/docs', app as any, document);

  const port = process.env.PORT || 3000;
  
  // 0.0.0.0' para escuchar en toda la red local
  await app.listen(port, '0.0.0.0'); 
  
  // Actualizamos los logs para que te den las rutas reales de tu red
  console.log(`🚀 SIAT-CD Backend corriendo en:`);
  console.log(`- Local:   http://localhost:${port}/api`);
  console.log(`- Red:     http://[IP_ADDRESS]:${port}/api`); // Tu IP de ipconfig
  console.log(`- Swagger: http://[IP_ADDRESS]:${port}/api/docs`);
}
bootstrap();
