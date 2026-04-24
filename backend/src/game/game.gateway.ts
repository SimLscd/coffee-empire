import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  },
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GameGateway.name);
  private playerSockets = new Map<number, Set<string>>();

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const playerId = payload.sub;

      client.data.playerId = playerId;

      if (!this.playerSockets.has(playerId)) {
        this.playerSockets.set(playerId, new Set());
      }
      this.playerSockets.get(playerId)!.add(client.id);

      this.logger.log(`Player ${playerId} connected (socket ${client.id})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const playerId = client.data.playerId;
    if (playerId && this.playerSockets.has(playerId)) {
      this.playerSockets.get(playerId)!.delete(client.id);
      if (this.playerSockets.get(playerId)!.size === 0) {
        this.playerSockets.delete(playerId);
      }
    }
  }

  getConnectedPlayerIds(): number[] {
    return Array.from(this.playerSockets.keys());
  }

  sendStateToPlayer(playerId: number, state: any) {
    const sockets = this.playerSockets.get(playerId);
    if (sockets) {
      for (const socketId of sockets) {
        this.server.to(socketId).emit('game:tick', state);
      }
    }
  }

  sendEventToPlayer(playerId: number, event: any) {
    const sockets = this.playerSockets.get(playerId);
    if (sockets) {
      for (const socketId of sockets) {
        this.server.to(socketId).emit('game:event', event);
      }
    }
  }
}
