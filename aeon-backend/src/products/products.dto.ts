import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateReleaseDto {
  @IsString() version: string;
  @IsString() type: string;
  @IsString() date: string;
  @IsString() status: string;
}

export class CreateProductDto {
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsString() version: string;
  @ApiProperty() @IsString() status: string;

  @ApiProperty({ type: [CreateReleaseDto] })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateReleaseDto)
  releases?: CreateReleaseDto[];
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
