import { Module } from '@nestjs/common';
import { PublicAvatarController } from './public-avatar.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, PublicAvatarController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
