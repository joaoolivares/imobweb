import { IsString, MaxLength, MinLength } from 'class-validator';

export class SendSellerChatMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(3000)
  content!: string;
}
