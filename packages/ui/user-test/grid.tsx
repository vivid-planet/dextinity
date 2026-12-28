import "./setup";

import { createRoot } from "react-dom/client";

import { CmsPrototype } from "../src/storybook/prototypes/cmsPrototype/CmsPrototype";
import { trackClicks } from "./bridge";

window.location.hash = "news-v4";
trackClicks();
createRoot(document.getElementById("root") as HTMLElement).render(<CmsPrototype />);
