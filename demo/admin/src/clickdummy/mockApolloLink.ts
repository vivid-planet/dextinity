/* eslint-disable @typescript-eslint/no-explicit-any -- untyped mock data replayed from recorded GraphQL responses */
import { ApolloLink, type FetchResult, Observable } from "@apollo/client";

import mockData from "./mockData.json";

type Recorded = { variables: Record<string, unknown>; response: FetchResult };
type DependentNode = Record<string, unknown>;

const byOp = mockData.byOp as unknown as Record<string, Recorded[]>;
const dependentsByFileId = mockData.dependentsByFileId as Record<string, DependentNode[]>;

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function findById(op: string, id: unknown) {
    return byOp[op]?.find((recorded) => recorded.variables.id === id)?.response;
}

function dependentsPage(fileId: string, offset = 0, limit = 100) {
    const nodes = (dependentsByFileId[fileId] ?? []).map((node) => ({ ...node, __typename: "Dependency" }));
    return { nodes: nodes.slice(offset, offset + limit), totalCount: nodes.length, __typename: "PaginatedDependencies" };
}

function resolve(operationName: string, variables: Record<string, any>): FetchResult | undefined {
    switch (operationName) {
        case "CurrentUser":
            return byOp.CurrentUser?.[0]?.response;
        case "DamItemsList": {
            const base = clone(byOp.DamItemsList.find((recorded) => !(recorded.variables.filter as any)?.searchText)?.response) as any;
            const searchText = String(variables.filter?.searchText ?? "").toLowerCase();
            let nodes = base.data.damItemsList.nodes as any[];
            if (searchText) {
                nodes = nodes.filter((node) => node.name.toLowerCase().includes(searchText));
            }
            if (variables.filter?.mimetypes) {
                const mimetypes: string[] = variables.filter.mimetypes;
                nodes = nodes.filter((node) => node.__typename !== "DamFile" || mimetypes.includes(node.mimetype));
            }
            for (const node of nodes) {
                if (node.dependents && dependentsByFileId[node.id]) {
                    node.dependents.totalCount = dependentsByFileId[node.id].length;
                }
            }
            base.data.damItemsList.nodes = nodes;
            base.data.damItemsList.totalCount = nodes.length;
            return base;
        }
        case "DamFileDependencies":
            return {
                data: {
                    item: { id: variables.id, dependents: dependentsPage(variables.id, variables.offset, variables.limit), __typename: "DamFile" },
                },
            };
        case "ChangeDependentsAllDependents":
            return { data: { damFile: { id: variables.id, dependents: dependentsPage(variables.id), __typename: "DamFile" } } };
        default:
            return findById(operationName, variables.id) ?? byOp[operationName]?.[0]?.response;
    }
}

export const mockApolloLink = new ApolloLink(
    (operation) =>
        new Observable((observer) => {
            const result = resolve(operation.operationName, operation.variables);
            if (!result) {
                // Not part of the click dummy: keep the query loading instead of showing the error dialog
                console.info(`[click dummy] no mock for ${operation.operationName}`, operation.variables);
                return;
            }
            const timeout = setTimeout(() => {
                observer.next(clone(result));
                observer.complete();
            }, 150);
            return () => clearTimeout(timeout);
        }),
);
