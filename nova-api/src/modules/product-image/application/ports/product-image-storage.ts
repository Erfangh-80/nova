export interface StoredProductImage { storageKey: string; }
export interface StoredProductImageEntry { storageKey: string; lastModified: Date; }

/** Physical file storage port. Keys are opaque and never accepted from clients. */
export interface ProductImageStorage {
    write(bytes: Buffer): Promise<StoredProductImage>;
    read(storageKey: string): Promise<Buffer | null>;
    delete(storageKey: string): Promise<void>;
    list(): Promise<StoredProductImageEntry[]>;
}
