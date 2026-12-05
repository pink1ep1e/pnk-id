import { createHash } from 'node:crypto';
import { Controller, Get, Headers, Param, Res } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { PrismaService } from '../prisma/prisma.service';

@Controller('v1/public/avatar')
export class PublicAvatarController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':userId')
  async getAvatar(
    @Param('userId') userId: string,
    @Headers('if-none-match') match: string | undefined,
    @Res() reply: FastifyReply,
  ) {
    reply.header('Cache-Control', 'public, no-cache');
    reply.header('Cross-Origin-Resource-Policy', 'cross-origin');
    reply.header('X-Content-Type-Options', 'nosniff');
    if (!/^[\w-]{1,64}$/.test(userId)) return reply.code(400).send();

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true, deletedAt: true },
    });
    if (!user) return reply.code(404).send();
    if (user.deletedAt || !user.avatarUrl) return reply.code(204).send();

    const image = /^data:(image\/(?:png|jpeg|webp|gif|avif));base64,([A-Za-z0-9+/]+=*)$/i.exec(user.avatarUrl);
    if (!image) return reply.code(204).send();

    const body = Buffer.from(image[2], 'base64');
    const etag = '"' + createHash('sha256').update(body).digest('base64url') + '"';
    reply.header('ETag', etag);
    if (match?.split(',').some((value) => value.trim().replace(/^W\//, '') === etag || value.trim() === '*')) {
      return reply.code(304).send();
    }
    return reply.type(image[1]).send(body);
  }
}
