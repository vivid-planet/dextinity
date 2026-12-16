import nextjsConfig from "../nextjs.js";
import { childrenRule } from "./childrenRule.js";

export * from "../nextjs.js";

export default [...nextjsConfig, childrenRule];
