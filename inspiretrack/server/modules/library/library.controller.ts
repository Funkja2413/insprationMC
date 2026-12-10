import { BadRequestException, Body, Controller, Get, Header, HttpCode, Post, Query, Req } from '@nestjs/common';
import { CanRole, NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type { Request } from 'express';
import { isLibraryCollection, MARKER_ROLE } from '@shared/api.interface';
import type {
  AddInterestCardTrackingResponse,
  LibraryCasesResponse,
  LibraryFoldersResponse,
  LibrarySession,
  LibraryTrackingResponse,
  SetLibraryStarResponse,
} from '@shared/api.interface';
import { AddInterestCardTrackingDto, SaveLibraryFoldersDto, SetLibraryStarDto } from './library.dto';
import { librarySession, starActor } from './library-session';
import { LibraryService } from './library.service';

@Controller('api/library')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get('session')
  @Header('Cache-Control', 'private, no-store')
  session(@Req() req: Request): LibrarySession {
    return librarySession(req.userContext);
  }

  @Get('cases')
  @Header('Cache-Control', 'private, no-store')
  async cases(@Req() req: Request, @Query('collection') collection?: string): Promise<LibraryCasesResponse> {
    const actor = librarySession(req.userContext).user?.userId;
    if (collection === undefined) return { cases: await this.library.listCases(actor) };
    if (!isLibraryCollection(collection)) throw new BadRequestException('请选择灵感库');
    return { cases: await this.library.listCases(actor, undefined, collection) };
  }

  @Post('stars')
  @HttpCode(200)
  @NeedLogin()
  @CanRole([MARKER_ROLE])
  async star(@Req() req: Request, @Body() dto: SetLibraryStarDto): Promise<SetLibraryStarResponse> {
    return { case: await this.library.setStar(starActor(req.userContext), dto) };
  }

  @Get('tracking')
  @Header('Cache-Control', 'private, no-store')
  async tracking(): Promise<LibraryTrackingResponse> {
    return this.library.listTracking();
  }

  @Post('tracking')
  @HttpCode(200)
  @NeedLogin()
  @CanRole([MARKER_ROLE])
  async addTracking(@Req() req: Request, @Body() dto: AddInterestCardTrackingDto): Promise<AddInterestCardTrackingResponse> {
    const session = librarySession(req.userContext);
    return this.library.addTracking(starActor(req.userContext), dto.cardId, session.user?.name ?? '');
  }

  @Get('folders')
  @NeedLogin()
  @CanRole([MARKER_ROLE])
  @Header('Cache-Control', 'private, no-store')
  async folders(@Req() req: Request, @Query('collection') collection: string): Promise<LibraryFoldersResponse> {
    if (!isLibraryCollection(collection)) throw new BadRequestException('请选择灵感库');
    return { folders: await this.library.listFolders(starActor(req.userContext), collection) };
  }

  @Post('folders')
  @HttpCode(200)
  @NeedLogin()
  @CanRole([MARKER_ROLE])
  async saveFolders(@Req() req: Request, @Body() dto: SaveLibraryFoldersDto): Promise<LibraryFoldersResponse> {
    return { folders: await this.library.saveFolders(starActor(req.userContext), dto.collection, dto.folders) };
  }
}
