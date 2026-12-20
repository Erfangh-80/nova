export interface Product {
    id: number;
    slug: string;
    name: string;
    brand: string;
    category: string;
    sku: string;
    description: string;
    price: number;
    oldPrice: number;
    rating: number;
    reviewCount: number;
    images: string[];
    colors: {
        name: string;
        value: string;
    }[];
    capacities: string[];
    specifications: {
        label: string;
        value: string;
    }[];
    highlights: string[];
    inStock: boolean;
}