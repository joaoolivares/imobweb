import { Body, Controller, Delete, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { SendChatMessageDto } from './dto/send-chat-message.dto';

@ApiTags('public-chat')
@Controller('public/merchants/:identifier/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('sessions')
  createSession(@Param('identifier') identifier: string, @Headers('origin') origin?: string) {
    return this.chatService.createSession(identifier, origin);
  }

  @Get('messages')
  getMessages(
    @Param('identifier') identifier: string,
    @Headers('origin') origin: string | undefined,
    @Headers('authorization') authorization: string | undefined
  ) {
    return this.chatService.getMessages(identifier, origin, authorization);
  }

  @Delete('sessions')
  deleteSession(
    @Param('identifier') identifier: string,
    @Headers('origin') origin: string | undefined,
    @Headers('authorization') authorization: string | undefined
  ) {
    return this.chatService.deleteSession(identifier, origin, authorization);
  }

  @Post('messages')
  sendMessage(
    @Param('identifier') identifier: string,
    @Headers('origin') origin: string | undefined,
    @Headers('authorization') authorization: string | undefined,
    @Body() dto: SendChatMessageDto
  ) {
    return this.chatService.sendMessage(identifier, origin, authorization, dto);
  }
}
