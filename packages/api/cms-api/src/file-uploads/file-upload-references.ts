import { type EntityMetadata, ReferenceKind } from "@mikro-orm/postgresql";

import { FileUpload } from "./entities/file-upload.entity";

export interface FileUploadReference {
    /** Includes the schema if the entity defines one. */
    table: string;
    column: string;
}

/**
 * Returns all database columns that link to a file upload through a relation.
 *
 * Many-to-many relations are included because MikroORM registers their pivot table as an entity with two many-to-one relations.
 */
export function getFileUploadReferences(entities: EntityMetadata[]): FileUploadReference[] {
    const references = new Map<string, FileUploadReference>();

    for (const metadata of entities) {
        if (metadata.abstract || metadata.virtual || metadata.embeddable) {
            continue;
        }

        const persistedColumns = new Set(metadata.props.filter((prop) => prop.persist !== false).flatMap((prop) => prop.fieldNames ?? []));
        const table = metadata.schema ? `${metadata.schema}.${metadata.tableName}` : metadata.tableName;

        for (const prop of metadata.props) {
            const ownsForeignKey = prop.kind === ReferenceKind.MANY_TO_ONE || (prop.kind === ReferenceKind.ONE_TO_ONE && prop.owner);

            if (!ownsForeignKey || prop.targetMeta?.className !== FileUpload.name) {
                continue;
            }

            for (const column of prop.joinColumns) {
                // A relation with `persist: false` can share its column with a persisted property
                if (persistedColumns.has(column)) {
                    // Entities using single table inheritance share a table, so the same column can occur more than once
                    references.set(`${table}.${column}`, { table, column });
                }
            }
        }
    }

    return [...references.values()];
}
