import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReleasesService } from './releases.service.js';
import { CreateReleaseDto, UpdateReleaseDto } from './releases.dto.js';

@ApiTags('Releases')
@Controller('releases')
export class ReleasesController {
  constructor(private readonly releasesService: ReleasesService) {}

  @Post()
  @ApiOperation({ summary: 'Log a new product release' })
  create(@Body() dto: CreateReleaseDto) {
    return this.releasesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all releases with pagination' })
  findAll(@Query() query: any) {
    return this.releasesService.findMany(query);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update release details' })
  update(@Param('id') id: string, @Body() dto: UpdateReleaseDto) {
    return this.releasesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove a release record' })
  remove(@Param('id') id: string) {
    return this.releasesService.delete(id);
  }
}
