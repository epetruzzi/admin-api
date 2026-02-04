import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ProductsService } from "./products.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { AuthGuard } from "../auth/auth.guard";

@Controller("products")
export class ProductsController {
  constructor(private service: ProductsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @UseGuards(AuthGuard)
  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.service.create({
      name: dto.name,
      price: dto.price,
      stock: dto.stock, // ✅ IMPORTANTE
      categoryId: dto.categoryId,
    });
  }

  @UseGuards(AuthGuard)
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateProductDto) {
    return this.service.update(id, dto);
  }

  @UseGuards(AuthGuard)
  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.service.remove(id);
  }
}
