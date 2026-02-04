import { IsArray, IsInt, IsPositive, IsUUID, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

class CreateSaleItemDto {
  @IsUUID()
  productId: string;

  @IsInt()
  @IsPositive()
  quantity: number;
}

export class CreateSaleDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items: CreateSaleItemDto[];
}
