export interface CartProductDto {
  id: string;
  sellerId: string | null;
  sellerName: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  category: string | null;
  inStock: boolean;
  stock: number;
}

export interface CartItemDto {
  id: string;
  productId: string;
  quantity: number;
  addedAt: string;
  updatedAt: string;
  availableQuantity: number;
  available: boolean;
  lineTotal: number;
  product: CartProductDto;
}

export interface CartDto {
  items: CartItemDto[];
  subtotal: number;
  itemCount: number;
}
