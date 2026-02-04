import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async summary() {
    const [productsCount, recentProducts, recentSales, allProductsForValue] =
      await Promise.all([
        this.prisma.product.count(),
        this.prisma.product.findMany({
          orderBy: { createdAt: "desc" },
          take: 10, // (en Figma se ven más líneas)
          select: { id: true, name: true, createdAt: true, stock: true },
        }),
        this.prisma.sale.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            items: { include: { product: true } },
          },
        }),
        this.prisma.product.findMany({
          select: { price: true, stock: true },
        }),
      ]);

    const inventoryValue = allProductsForValue.reduce(
      (acc, p) => acc + p.price * (p.stock ?? 0),
      0,
    );

    const top = await this.prisma.saleItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    const topProducts = await this.prisma.product.findMany({
      where: { id: { in: top.map((t) => t.productId) } },
      select: { id: true, name: true },
    });

    const nameById = new Map(topProducts.map((p) => [p.id, p.name]));

    const topSelling = top.map((t) => ({
      productId: t.productId,
      name: nameById.get(t.productId) ?? "Producto eliminado",
      quantity: t._sum.quantity ?? 0,
    }));

    const recentSalesUi = recentSales.map((s) => {
      const total = s.items.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
      return {
        id: s.id,
        createdAt: s.createdAt,
        total,
      };
    });

    return {
      productsCount,
      inventoryValue,
      recentProducts,
      recentSales: recentSalesUi,
      topSelling,
    };
  }
}
