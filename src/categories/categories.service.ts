import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async create(name: string) {
    return this.prisma.category.create({ data: { name } });
  }

  async update(id: string, name: string) {
    try {
      return await this.prisma.category.update({ where: { id }, data: { name } });
    } catch {
      throw new NotFoundException('Category not found');
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.category.delete({ where: { id } });
    } catch {
      throw new NotFoundException('Category not found');
    }
  }
}
