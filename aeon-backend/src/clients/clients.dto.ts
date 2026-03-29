import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateClientDto {
  @ApiProperty({ example: 'Client Alpha' })
  @IsString()
  @IsNotEmpty()
  name: string;
}

export class UpdateClientDto extends PartialType(CreateClientDto) {}
