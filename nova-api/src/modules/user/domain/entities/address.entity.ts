export interface Address {
    id: string;
    userId: string;
    title: string | null;
    receiverName: string;
    receiverPhone: string;
    province: string;
    city: string;
    address: string;
    postalCode: string;
    unit: string | null;
    plaque: string | null;
    latitude: number | null;
    longitude: number | null;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
}