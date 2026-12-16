import type { StorageOptions } from "@google-cloud/storage";

export interface BlobStorageGcsConfig {
    driver: "gcs";
    gcs: StorageOptions & { bucket: string };
}
