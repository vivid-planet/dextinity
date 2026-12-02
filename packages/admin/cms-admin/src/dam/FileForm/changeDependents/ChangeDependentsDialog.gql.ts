import { gql } from "@apollo/client";

import { changeDependentsFileFragment } from "./ChangeDependentsFile.fragment";

export const changeDependentsFileQuery = gql`
    query ChangeDependentsFile($id: ID!) {
        damFile(id: $id) {
            ...ChangeDependentsFile
        }
    }
    ${changeDependentsFileFragment}
`;

export const changeDependentsAllDependentsQuery = gql`
    query ChangeDependentsAllDependents($id: ID!) {
        damFile(id: $id) {
            id
            dependents(offset: 0, limit: 100, filter: { visible: { equal: true } }) {
                nodes {
                    rootGraphqlObjectType
                    rootId
                    rootColumnName
                    jsonPath
                    name
                    secondaryInformation
                    visible
                    scope
                }
                totalCount
            }
        }
    }
`;
