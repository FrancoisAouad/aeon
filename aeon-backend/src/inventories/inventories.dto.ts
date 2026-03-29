import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, IsEnum, IsArray, ArrayMinSize } from 'class-validator';

export enum InventoryStatus {
  IN_STOCK = 'In Stock',
  LOW_STOCK = 'Low Stock',
  OUT_OF_STOCK = 'Out of Stock',
}

export class CreateInventoryDto {
  @ApiProperty({ description: 'Stock Keeping Unit identifier', example: 'SR001' })
  @IsString()
  sku: string;

  @ApiProperty({ description: 'Product or asset name', example: 'Server Rack 42U' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Current stock quantity', example: 50 })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiProperty({ description: 'Asset category', example: 'Hardware' })
  @IsString()
  category: string;

  @ApiProperty({ description: 'Price per unit', example: 1200.0 })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiProperty({ description: 'Current availability status', enum: InventoryStatus })
  @IsEnum(InventoryStatus)
  inventoryStatus: InventoryStatus | string;
}

export class DeleteManyInventoriesDto {
  @ApiProperty({
    description: 'Array of Inventory UUIDs to delete',
    example: ['uuid-1', 'uuid-2'],
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  ids: string[];
}

export class UpdateInventoryDto extends PartialType(CreateInventoryDto) {}
