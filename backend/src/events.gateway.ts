import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Realtids-integrationen mellem web og app.
 *  - offer.created / offer.updated  → sendes til alle (appen opdaterer listen live)
 *  - reservation.created / .updated → sendes kun til butikkens "rum" (web-dashboardet)
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway {
  @WebSocketServer() server: Server;

  /** Web-dashboardet kalder denne for at lytte på én butiks reservationer */
  @SubscribeMessage('joinStore')
  joinStore(@MessageBody() storeId: number, @ConnectedSocket() socket: Socket) {
    socket.join(`store:${storeId}`);
    return { joined: storeId };
  }

  offerChanged(event: 'offer.created' | 'offer.updated', offer: unknown) {
    this.server.emit(event, offer);
  }

  reservationChanged(
    event: 'reservation.created' | 'reservation.updated',
    storeId: number,
    reservation: unknown,
  ) {
    this.server.to(`store:${storeId}`).emit(event, reservation);
  }
}
