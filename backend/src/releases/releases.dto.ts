import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateReleaseDto {
  @ApiProperty({ example: '1.2.3' })
  @IsString()
  @IsNotEmpty()
  version: string;

  @ApiProperty({ example: 'Major' })
  @IsString()
  type: string;

  @ApiProperty({ example: 'Oct 15' })
  @IsString()
  date: string;

  @ApiProperty({ example: 'Released' })
  @IsString()
  status: string;

  @ApiProperty({ description: 'The ID of the parent product' })
  @IsUUID()
  productId: string;
}

export class UpdateReleaseDto extends PartialType(CreateReleaseDto) {}
