import { KV_COST_MAP } from "./kvCostMap";
import { OPEN_AI_COST_MAP } from "./openAiCostMap";

export const COST_MAPS = {
    ...OPEN_AI_COST_MAP,
    ...KV_COST_MAP,
    ...OPENROUTER_COST_MAP,
}