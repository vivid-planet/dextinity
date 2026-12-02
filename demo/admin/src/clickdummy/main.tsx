import { createRoot } from "react-dom/client";

import { ClickDummyApp } from "./ClickDummyApp";

// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
createRoot(document.getElementById("root")!).render(<ClickDummyApp />);
