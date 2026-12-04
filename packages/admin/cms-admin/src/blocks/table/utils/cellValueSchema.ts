import { z } from "zod";

// Only the cell block knows the shape of a cell payload.
export const cellValueSchema = z.record(z.string(), z.unknown());
