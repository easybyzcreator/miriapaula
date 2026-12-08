import { CartItem, Product } from '../types';

/**
 * Retorna se o produto usa o modo "Venda por unidade com pedido mínimo" (Opção 1)
 */
export function isUnitPricedProduct(product?: Product | null): boolean {
  if (!product) return false;
  return Boolean(
    product.unitPricingEnabled &&
    product.minQuantity &&
    product.minQuantity >= 1 &&
    (product.minQuantityPrice || 0) > 0
  );
}

/**
 * Retorna o preço efetivo de cada unidade adicional (+1)
 */
export function getExtraUnitPrice(product: Product): number {
  if (typeof product.extraUnitPrice === 'number' && product.extraUnitPrice > 0) {
    return product.extraUnitPrice;
  }
  const minQ = Math.max(1, product.minQuantity || 1);
  const basePrice = product.minQuantityPrice || product.price || 0;
  return Math.round((basePrice / minQ) * 100) / 100;
}

/**
 * Calcula o preço total de um produto com venda por unidade + pedido mínimo para uma quantidade específica.
 * Ex: minQuantity = 10, minQuantityPrice = 22.00, extraUnitPrice = 2.20
 * - 10 un. => 22.00
 * - 13 un. => 22.00 + (3 * 2.20) = 28.60
 */
export function calculateUnitPricingTotal(product: Product, quantity: number): number {
  const minQ = Math.max(1, product.minQuantity || 1);
  const basePrice = product.minQuantityPrice || 0;
  const extraPrice = getExtraUnitPrice(product);
  const effectiveQty = Math.max(minQ, quantity);
  const extraUnits = Math.max(0, effectiveQty - minQ);
  const total = basePrice + extraUnits * extraPrice;
  return Math.round(total * 100) / 100;
}

/**
 * Calcula o subtotal de um item no carrinho (incluindo acompanhamentos, tamanhos ou venda por unidade)
 */
export function calculateCartItemTotal(item: CartItem, product?: Product | null): number {
  if (!product) return 0;
  const sidesUnitPrice = item.mealOptions?.sides
    ? item.mealOptions.sides.reduce((sum, s) => sum + s.price, 0)
    : 0;

  if (isUnitPricedProduct(product) && !item.selectedSize) {
    const productTotal = calculateUnitPricingTotal(product, item.quantity);
    return Math.round((productTotal + sidesUnitPrice * item.quantity) * 100) / 100;
  }

  const basePrice = item.selectedSize
    ? item.selectedSize.price
    : ((product.price && product.price > 0) ? product.price : (product.oldPrice || 0));

  return Math.round((basePrice + sidesUnitPrice) * item.quantity * 100) / 100;
}

/**
 * Analisa texto de atalhos rápidos (ex: "10, 20, 50, 100") para lista ordenada de inteiros únicos >= minQuantity
 */
export function parseQuickQuantities(raw: string, minQuantity: number = 1): number[] {
  if (!raw || !raw.trim()) return [];
  const parsed = raw
    .split(/[,;|\s]+/)
    .map(part => parseInt(part.replace(/\D/g, ''), 10))
    .filter(n => !isNaN(n) && n >= Math.max(1, minQuantity));
  return Array.from(new Set(parsed)).sort((a, b) => a - b);
}
