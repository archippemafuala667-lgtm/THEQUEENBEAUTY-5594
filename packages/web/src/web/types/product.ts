export interface Product {
  id: number;
  externalId?: string | null;
  category: string;
  subCategory?: string | null;
  name: string;
  brand?: string | null;
  price: number;
  currency?: string | null;
  priceLabel?: string | null;
  packaging?: string | null;
  shortDescription?: string | null;
  longDescription?: string | null;
  tags?: string | null;
  imageUrl1?: string | null;
  imageUrl2?: string | null;
  imageUrl3?: string | null;
  sizes?: string | null;
  colors?: string | null;
  stock?: number | null;
  contact?: string | null;
  featured?: boolean | null;
  createdAt?: string | Date | null;
}
