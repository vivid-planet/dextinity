import { HttpResponse } from "msw";

import { graphqlApi } from "./graphqlApi";

export const filmsQueryHandler = graphqlApi.query("Films", () =>
    HttpResponse.json({
        data: {
            allFilms: {
                films: [{ title: "A New Hope" }, { title: "The Empire Strikes Back" }, { title: "Return of the Jedi" }],
            },
        },
    }),
);

export const filmsWithUnknownFieldQueryHandler = graphqlApi.query("FilmsWithUnknownField", () =>
    HttpResponse.json({
        errors: [{ message: 'Cannot query field "somenotavailablefield" on type "Film".', locations: [{ line: 1, column: 46 }] }],
    }),
);
