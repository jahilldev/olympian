import { Body, Controller, Delete, Get, Put, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { CharacterDto, CharacterUpdateDto } from '../character.dto.js';
import { CharacterService } from '../character.service.js';

@Controller('api/character')
@UseGuards(AccessGuard)
export class CharacterAppController {
  constructor(private readonly character: CharacterService) {}

  @Get()
  @ApiOkResponse({ type: CharacterDto })
  read(): Promise<CharacterDto> {
    return this.character.read();
  }

  @Put()
  @ApiOkResponse({ type: CharacterDto })
  update(@Body() body: CharacterUpdateDto): Promise<CharacterDto> {
    return this.character.update(body);
  }

  @Delete()
  @ApiOkResponse({ type: CharacterDto })
  reset(): Promise<CharacterDto> {
    return this.character.reset();
  }
}
