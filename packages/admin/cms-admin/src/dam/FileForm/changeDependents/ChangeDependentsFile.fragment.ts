import { gql } from "@apollo/client";

export const changeDependentsFileFragment = gql`
    fragment ChangeDependentsFile on DamFile {
        id
        name
        size
        mimetype
        fileUrl
        folder {
            id
            name
            parents {
                id
                name
            }
        }
        image {
            width
            height
            previewUrl: url(width: 640, height: 360)
        }
    }
`;
