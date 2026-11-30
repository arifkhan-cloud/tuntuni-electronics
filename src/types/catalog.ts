export type Availability = "available" | "unavailable" | "out-of-stock" | "discontinued" | "quote";

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  subcategory: string;
  description: string;
  image: string;
  price: number | null;
  discountPrice: number | null;
  unit: string;
  stockQuantity: number | null;
  minimumOrderQuantity: number;
  availability: Availability;
  features: string[];
  specifications: Record<string, string>;
  warranty: string;
  tags: string[];
  featured: boolean;
  relatedProducts: string[];
  datasheet: string | null;
  deliveryInformation?: string;
  sample?: boolean;
};

export type Category = {
  id: string;
  name: string;
  description: string;
  subcategories: string[];
};

export type CartLine = { productId: string; quantity: number };

export type CustomerDetails = {
  name: string;
  phone: string;
  email: string;
  preferredDate: string;
  preferredTime: string;
  fulfilment: "Delivery" | "Pickup" | "";
  address: string;
  notes: string;
};

export type ImportValidation = {
  products: Product[];
  errors: string[];
  warnings: string[];
};
