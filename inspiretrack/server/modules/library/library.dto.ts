import { Transform, Type, type TransformFnParams } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNotEmpty, IsString, IsUUID, Matches, MaxLength, ValidateNested } from 'class-validator';
import {
  INTEREST_CARD_ID_PATTERN,
  LIBRARY_COLLECTIONS,
  type AddInterestCardTrackingRequest,
  type SaveLibraryFoldersRequest,
  type SetLibraryStarRequest,
} from '@shared/api.interface';

export class SetLibraryStarDto implements SetLibraryStarRequest {
  @Transform(({ obj, key }: TransformFnParams) => obj[key])
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  caseId!: string;

  // The platform enables implicit conversion. Preserve false and reject non-boolean JSON values.
  @Transform(({ obj, key }: TransformFnParams) => obj[key])
  @IsBoolean()
  active!: boolean;

  @IsUUID('4')
  requestId!: string;
}

class LibraryFolderDto {
  @IsUUID('4') id!: string;
  @IsString() @IsNotEmpty() @MaxLength(40) name!: string;
  @IsArray() @ArrayMaxSize(1000) @IsString({ each: true }) @MaxLength(2048, { each: true }) caseIds!: string[];
}

export class AddInterestCardTrackingDto implements AddInterestCardTrackingRequest {
  @Transform(({ obj, key }: TransformFnParams) => {
    const value: unknown = obj[key];
    return typeof value === 'string' ? value.trim() : value;
  })
  @IsString()
  @Matches(INTEREST_CARD_ID_PATTERN, { message: '请输入 tt 开头、以 01 或 22 结尾的兴趣卡 ID' })
  cardId!: string;
}

export class SaveLibraryFoldersDto implements SaveLibraryFoldersRequest {
  @IsString() @IsIn(LIBRARY_COLLECTIONS) collection!: 'interest' | 'marketing';
  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => LibraryFolderDto)
  folders!: LibraryFolderDto[];
}
