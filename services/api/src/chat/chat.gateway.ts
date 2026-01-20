import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';

type AuthedSocket = Socket & { data: { userId?: string } };

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  path: '/ws',
})
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly chat: ChatService,
  ) {}

  async handleConnection(client: AuthedSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        (client.handshake.headers.authorization?.toString().startsWith('Bearer ')
          ? client.handshake.headers.authorization.toString().slice('Bearer '.length)
          : undefined);

      if (!token) {
        client.disconnect();
        return;
      }
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      client.data.userId = payload.sub;
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('join')
  async join(@MessageBody() body: { matchId: string }, @ConnectedSocket() client: AuthedSocket) {
    if (!client.data.userId) return { ok: false };
    await client.join(`match:${body.matchId}`);
    return { ok: true };
  }

  @SubscribeMessage('send')
  async send(
    @MessageBody() body: { matchId: string; text: string },
    @ConnectedSocket() client: AuthedSocket,
  ) {
    const userId = client.data.userId;
    if (!userId) return { ok: false };

    const message = await this.chat.sendMessage(userId, body.matchId, body.text);
    this.server.to(`match:${body.matchId}`).emit('message', message);

    // TODO: translation pipeline will emit translated versions later
    return { ok: true, message };
  }
}

