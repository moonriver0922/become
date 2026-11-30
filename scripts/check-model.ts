import { compatibility } from "../src/server/learning-model";
import { modelConfig } from "../src/server/model-config";
import { friendlyProviderFailure } from "../src/server/ai-errors";
import { Store } from "../src/server/store";
async function main() {
  const config = modelConfig();
  if (!config.configured) {
    console.error(
      "OpenAI key is not configured. Paste it in the local app settings.",
    );
    process.exitCode = 1;
    return;
  }
  const store = new Store(
    process.env.BECOME_USAGE_DB_PATH ||
      process.env.BECOME_DB_PATH ||
      ".data/become.sqlite",
  );
  try {
    store.reserveCall("local", config.dailyLimit);
    const check = await compatibility(process.env);
    if (!check.value.ready) throw Error("Compatibility not confirmed");
    console.log(
      JSON.stringify({
        connected: true,
        model: check.stamp.model,
        effort: check.stamp.effort,
        learningEvidenceCreated: false,
      }),
    );
  } catch (e) {
    console.error(friendlyProviderFailure(e));
    process.exitCode = 1;
  } finally {
    store.close();
  }
}
void main();
