import { Optional } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { OrderStatus } from '@food-delvry/shared';
import { PushService } from '../push/push.service.js';

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: '*' },
})
export class RealtimeGateway {
  @WebSocketServer()
  server!: Server;

  constructor(@Optional() private readonly push?: PushService) {}

  @SubscribeMessage('join:order')
  handleJoinOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() orderId: string,
  ) {
    client.join(`order:${orderId}`);
    return { joined: `order:${orderId}` };
  }

  @SubscribeMessage('join:restaurant')
  handleJoinRestaurant(
    @ConnectedSocket() client: Socket,
    @MessageBody() restaurantId: string,
  ) {
    client.join(`restaurant:${restaurantId}`);
    return { joined: `restaurant:${restaurantId}` };
  }

  @SubscribeMessage('join:rider')
  handleJoinRider(
    @ConnectedSocket() client: Socket,
    @MessageBody() riderId: string,
  ) {
    client.join(`rider:${riderId}`);
    client.join('riders:all');
    return { joined: `rider:${riderId}` };
  }

  emitOrderUpdate(orderId: string, payload: { orderStatus: OrderStatus }) {
    this.server?.to(`order:${orderId}`).emit('order:update', payload);
  }

  emitOrderReadyForPickup(payload: {
    orderId: string;
    orderNumber: string;
    restaurantId: string;
    restaurantName: string;
    pickupPin: string;
    items: { itemCode: string; name: string; quantity: number }[];
    readyAt: string;
  }) {
    this.server?.to('riders:all').emit('order:ready', payload);
    this.server
      ?.to(`restaurant:${payload.restaurantId}`)
      .emit('order:ready', payload);
    void this.push?.notifyOnlineRiders({
      orderId: payload.orderId,
      orderNumber: payload.orderNumber,
      restaurantName: payload.restaurantName,
      pickupPin: payload.pickupPin,
    });
  }

  emitNewRestaurantOrder(restaurantId: string, order: unknown) {
    this.server?.to(`restaurant:${restaurantId}`).emit('order:new', order);
    const o = order as { id?: string; orderNumber?: string; totalPaise?: number };
    if (o?.id && o?.orderNumber) {
      void this.push?.notifyRestaurantOwner(restaurantId, {
        orderId: o.id,
        orderNumber: o.orderNumber,
        totalPaise: o.totalPaise,
      });
    }
  }

  emitRiderLocation(orderId: string, coords: { lat: number; lng: number }) {
    this.server?.to(`order:${orderId}`).emit('rider:location', coords);
  }

  emitRiderAssigned(
    restaurantId: string,
    payload: {
      orderId: string;
      orderNumber: string;
      riderName: string;
      riderPhone: string;
      vehicleNumber: string;
      acceptedAt: string;
    },
  ) {
    this.server?.to(`restaurant:${restaurantId}`).emit('rider:assigned', payload);
    this.server?.to(`order:${payload.orderId}`).emit('rider:assigned', payload);
  }
}
