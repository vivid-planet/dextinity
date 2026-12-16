import { actionLogsHandlers } from "./actionLogsHandlers";
import { currentUserHandler } from "./currentUserHandler";
import { fullTextSearchHandler, fullTextSearchTypesHandler } from "./fullTextSearchHandler";
import { globalActionLogHandlers } from "./globalActionLogHandlers";

export const handlers = [currentUserHandler, fullTextSearchHandler, fullTextSearchTypesHandler, ...actionLogsHandlers, ...globalActionLogHandlers];
