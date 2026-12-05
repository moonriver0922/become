import type { learningState } from "../../src/server/learning-app";
export type State = ReturnType<typeof learningState>;
export type Run = (
  action: string,
  id: string | null,
  input?: Record<string, unknown>,
) => Promise<void | false>;
