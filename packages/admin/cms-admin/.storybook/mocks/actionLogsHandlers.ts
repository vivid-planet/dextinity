import { HttpResponse } from "msw";

import { graphqlApi } from "./graphqlApi";

const mockLogs = [
    {
        __typename: "ActionLog",
        id: "log6",
        user: { __typename: "ActionLogsUser", id: "alice", name: "Alice" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440004",
        version: 2,
        type: "updated",
        createdAt: "2026-05-29T10:00:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "" },
    },
    {
        __typename: "ActionLog",
        id: "log5",
        user: { __typename: "ActionLogsUser", id: "alice", name: "Alice" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440004",
        version: 1,
        type: "created",
        createdAt: "2026-05-29T09:00:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "Summer Sale", slug: "summer-sale" },
    },
    {
        __typename: "ActionLog",
        id: "log4",
        user: { __typename: "ActionLogsUser", id: "alice", name: "Alice" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440003",
        version: 1,
        type: "deleted",
        createdAt: "2026-05-28T09:00:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "Old Promotion", slug: "old-promotion" },
    },
    {
        __typename: "ActionLog",
        id: "log3",
        user: { __typename: "ActionLogsUser", id: "bob", name: "Bob" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440002",
        version: 3,
        type: "updated",
        createdAt: "2026-05-27T15:30:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "Release 9.0", slug: "release-9-0" },
    },
    {
        __typename: "ActionLog",
        id: "log2",
        user: { __typename: "ActionLogsUser", id: "bob", name: "Bob" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440002",
        version: 2,
        type: "updated",
        createdAt: "2026-05-27T14:00:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "Release 9.0 (draft)", slug: "release-9-0" },
    },
    {
        __typename: "ActionLog",
        id: "log1",
        user: { __typename: "ActionLogsUser", id: "bob", name: "Bob" },
        entityName: "News",
        entityId: "550e8400-e29b-41d4-a716-446655440002",
        version: 1,
        type: "created",
        createdAt: "2026-05-27T13:00:00Z",
        scope: [{ domain: "main", language: "en" }],
        snapshot: { title: "Release", slug: "release" },
    },
];

const mockNodes = mockLogs.map((log) => ({
    ...log,
    displayName: log.snapshot?.title || null,
    snapshotUser: null,
    previousVersion: mockLogs.find((previous) => previous.entityId === log.entityId && previous.version === log.version - 1) ?? null,
}));

type MockFilter = { entityId?: { equal?: string }; version?: { lowerThan?: number } };

const buildResponse = (filter?: MockFilter) => {
    let nodes = mockNodes;
    if (filter?.entityId?.equal) {
        nodes = nodes.filter((node) => node.entityId === filter.entityId?.equal);
    }
    if (filter?.version?.lowerThan != null) {
        nodes = nodes.filter((node) => node.version < (filter.version?.lowerThan ?? 0));
    }
    return { __typename: "PaginatedActionLogs", nodes, totalCount: nodes.length };
};

export const actionLogsHandlers = ["ActionLogs", "ActionLogDialog"].map((operationName) =>
    graphqlApi.query(operationName, ({ variables }) =>
        HttpResponse.json({
            data: {
                actionLogs: buildResponse(variables.filter as MockFilter | undefined),
            },
        }),
    ),
);
