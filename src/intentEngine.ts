
export type VoiceIntent =
  | "ADD_TASK"
  | "DELETE_TASK"
  | "ADD_LIST_ITEM"
  | "DELETE_LIST_ITEM"
  | "ASK_DESTINATION"
  | "UNKNOWN";

export interface ParsedCommand {
  intent: VoiceIntent;
  item: string;
}

const normalize = (value: string) =>
  value.toLowerCase()
    .replace(/[.,!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export function parseVoiceCommand(text: string): ParsedCommand {
  const command = normalize(text);

  const isDelete =
    /\b(delete|remove|erase|cancel|get rid of|forget|clear)\b/.test(command);

  const isAdd =
    /\b(add|create|put|include|save)\b/.test(command);

  const isList =
    /\b(grocery|groceries|shopping|shopping list)\b/.test(command);

  const isPlanner =
    /\b(task|tasks|planner|to-do|todo|reminder|reminders|schedule)\b/.test(command);

  let intent: VoiceIntent = "UNKNOWN";

  if (isDelete && isList) {
    intent = "DELETE_LIST_ITEM";
  } else if (isDelete && isPlanner) {
    intent = "DELETE_TASK";
  } else if (isAdd && isList) {
    intent = "ADD_LIST_ITEM";
  } else if (isAdd && isPlanner) {
    intent = "ADD_TASK";
  } else if (isAdd && !isList && !isPlanner) {
    intent = "ASK_DESTINATION";
  }

  if (intent === "UNKNOWN") {
    return { intent, item: "" };
  }

  let item = command;

  item = item.replace(
    /^(please\s+)?(can you\s+|could you\s+|would you\s+|i want you to\s+|i need you to\s+)?/,
    ""
  );

  item = item.replace(
    /^(delete|remove|erase|cancel|get rid of|forget|clear|add|create|put|include|save)\s+/,
    ""
  );

  item = item.replace(
    /\s+from my\s+(shopping\s+)?list$/,
    ""
  );

  item = item.replace(
    /\s+(to|from|in|into)\s+my\s+(daily\s+)?(planner|tasks|task list|to-do list|shopping list|list)$/,
    ""
  );

  item = item.replace(
    /\b(the|my|a|an|task|tasks|planner|to-do|todo|reminder|reminders|schedule|list|shopping|grocery|groceries|please)\b/g,
    " "
  );

  item = item.replace(/[.,!?]/g, "");
  item = item.replace(/\s+/g, " ").trim();

  return { intent, item };
}
