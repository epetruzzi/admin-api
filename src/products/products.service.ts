import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: { category: true },
    });
  }

  async create(data: { name: string; price: number; stock?: number; categoryId: string }) {
    const category = await this.prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new BadRequestException("Invalid categoryId");

    return this.prisma.product.create({
      data: {
        name: data.name,
        price: data.price,
        stock: data.stock ?? 0,
        categoryId: data.categoryId,
      },
      include: { category: true },
    });
  }

  async update(
    id: string,
    data: { name?: string; price?: number; stock?: number; categoryId?: string },
  ) {
    if (data.categoryId) {
      const category = await this.prisma.category.findUnique({ where: { id: data.categoryId } });
      if (!category) throw new BadRequestException("Invalid categoryId");
    }

    try {
      return await this.prisma.product.update({
        where: { id },
        data,
        include: { category: true },
      });
    } catch {
      throw new NotFoundException("Product not found");
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.product.delete({ where: { id } });
    } catch {
      throw new NotFoundException("Product not found");
    }
  }
}
