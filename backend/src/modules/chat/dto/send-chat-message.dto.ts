import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class SendChatMessageDto {
  @IsUUID(4)
  clientMessageId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(3000)
  content!: string;
}
