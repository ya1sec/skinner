// The agents' tools by their installed names, for the worker that gives them and the page that draws their calls.

import { agentTool } from "@earendil-works/pi-roam/v1";
import { SkinnerToolsKind } from "./contract.ts";

export const GUIDE = agentTool(SkinnerToolsKind.name, "guide");
export const READ = agentTool(SkinnerToolsKind.name, "read");
export const SAVE = agentTool(SkinnerToolsKind.name, "save");
export const OFFER = agentTool(SkinnerToolsKind.name, "offer");
