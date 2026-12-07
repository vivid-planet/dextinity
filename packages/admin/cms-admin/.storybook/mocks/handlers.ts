import { actionLogsHandlers } from "./actionLogsHandlers";
import { currentUserHandler } from "./currentUserHandler";
import { globalActionLogHandlers } from "./globalActionLogHandlers";

export const handlers = [currentUserHandler, ...actionLogsHandlers, ...globalActionLogHandlers];
