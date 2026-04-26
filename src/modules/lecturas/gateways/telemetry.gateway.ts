import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*', // En producción, especificar el dominio del frontend
  },
  namespace: 'telemetria',
})
export class TelemetryGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('TelemetryGateway');

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway Initialized');
  }

  handleConnection(client: Socket, ...args: any[]) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Envía una actualización de lectura a todos los clientes conectados
   */
  broadcastReading(data: any) {
    this.server.emit('nueva-lectura', data);
  }

  /**
   * Envía un evento de alerta a todos los clientes
   */
  broadcastAlert(alert: any) {
    this.server.emit('alerta-riesgo', alert);
  }
}
