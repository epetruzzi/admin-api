import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateSaleDto } from "./dto/create-sale.dto";

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.sale.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
  }

  async create(dto: CreateSaleDto) {
    if (!dto.items?.length) {
      throw new BadRequestException("La venta debe tener al menos 1 item");
    }

    // ✅ Agrupar por productId (por si viene repetido)
    const grouped = new Map<string, number>();
    for (const it of dto.items) {
      if (!it.productId) throw new BadRequestException("productId inválido");
      if (!Number.isInteger(it.quantity) || it.quantity <= 0) {
        throw new BadRequestException("quantity inválida");
      }
      grouped.set(it.productId, (grouped.get(it.productId) ?? 0) + it.quantity);
    }

    const items = Array.from(grouped.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    }));

    const productIds = items.map((i) => i.productId);

    return this.prisma.$transaction(async (tx) => {
      // 1) Traer productos con stock + price
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, price: true, stock: true, name: true },
      });

      if (products.length !== productIds.length) {
        throw new BadRequestException("Uno o más productos no existen");
      }

      const byId = new Map(products.map((p) => [p.id, p]));

      // 2) Validar stock suficiente (pre-chequeo para mensaje claro)
      for (const it of items) {
        const p = byId.get(it.productId)!;
        const available = p.stock ?? 0;
        if (it.quantity > available) {
          throw new BadRequestException(
            `Stock insuficiente para "${p.name}". Disponible: ${available}, solicitado: ${it.quantity}`
          );
        }
      }

      // 3) Crear sale
      const sale = await tx.sale.create({ data: {} });

      // 4) Crear items con unitPrice fijo al momento de la venta
      await tx.saleItem.createMany({
        data: items.map((i) => ({
          saleId: sale.id,
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: byId.get(i.productId)!.price,
        })),
      });

      // 5) Descontar stock de forma segura (evita sobreventa en concurrencia)
      for (const it of items) {
        const updated = await tx.product.updateMany({
          where: { id: it.productId, stock: { gte: it.quantity } },
          data: { stock: { decrement: it.quantity } },
        });

        if (updated.count !== 1) {
          // Si esto pasa, alguien vendió antes en paralelo: rollback total
          throw new BadRequestException(
            "Stock insuficiente (venta concurrente). Reintentá la operación."
          );
        }
      }

      // 6) Devolver venta completa
      return tx.sale.findUnique({
        where: { id: sale.id },
        include: { items: { include: { product: true } } },
      });
    });
  }

  async generate() {
    const product = await this.prisma.product.findFirst({
      orderBy: { createdAt: "desc" },
      select: { id: true, price: true, stock: true, name: true },
    });

    if (!product) throw new BadRequestException("No products available to create a sale");

    const available = product.stock ?? 0;
    if (available < 1) {
      throw new BadRequestException(`No hay stock para "${product.name}"`);
    }

    // Usar create() para reutilizar la misma lógica
    return this.create({
      items: [{ productId: product.id, quantity: 1 }],
    });
  }
}
