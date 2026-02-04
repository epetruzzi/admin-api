import { Controller, Get, Post, UseGuards, Body } from '@nestjs/common';
import { SalesService } from './sales.service';
import { AuthGuard } from '../auth/auth.guard';
import { CreateSaleDto } from "./dto/create-sale.dto";

@Controller('sales')
export class SalesController {
  constructor(private service: SalesService) {}

  @UseGuards(AuthGuard)
  @Post('generate')
  generate() {
    return this.service.generate();
  }

  @UseGuards(AuthGuard)
@Post()
create(@Body() dto: CreateSaleDto) {
  return this.service.create(dto);
}

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
