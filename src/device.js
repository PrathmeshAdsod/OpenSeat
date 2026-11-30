import { initializeApp } from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
  GoogleAIBackend,
} from "firebase/ai";
import { facilities, prefSchema } from "./domain";
import { groundPreferences } from "./grounding";
const featureList = {
  type: "array",
  items: { type: "string", enum: facilities },
};
const properties = {
  required: featureList,
  preferred: featureList,
  interests: { type: "array", items: { type: "string" } },
  gap: { type: "integer" },
  from: { type: "integer" },
  until: { type: "integer" },
};
const schema = {
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
};
const lang = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};
let app;
window.addEventListener("message", async (e) => {
  if (
    e.source !== parent ||
    e.origin !== location.origin ||
    e.data?.type !== "interpret" ||
    !e.ports[0]
  )
    return;
  const port = e.ports[0];
  try {
    const { text, config } = e.data;
    if (typeof text !== "string" || !text.trim() || text.length > 2000)
      throw Error();
    app ??= initializeApp(config);
    const model = getGenerativeModel(
      getAI(app, { backend: new GoogleAIBackend() }),
      {
        mode: InferenceMode.ONLY_ON_DEVICE,
        onDeviceParams: {
          createOptions: lang,
          promptOptions: { responseConstraint: schema },
        },
      },
    );
    await model.initializeDeviceModel((progress) =>
      port.postMessage({ progress }),
    );
    const result = await model.generateContent(
      "Interpret attendee preferences. Required facilities are explicit needs; preferred facilities are flexible. Omit unmentioned facilities. Interests are short topics. gap is requested transition minutes, default 0. from and until are minutes after midnight, default 0 and 1440. Do not infer diagnoses. Return JSON. Attendee text: " +
        JSON.stringify(text),
    );
    if (result.response.inferenceSource !== InferenceSource.ON_DEVICE)
      throw Error();
    port.postMessage({
      value: groundPreferences(text, JSON.parse(result.response.text())),
      source: "ON_DEVICE",
    });
  } catch {
    port.postMessage({
      error:
        "Chrome could not interpret this note locally. Try the preference fields below.",
    });
  } finally {
    port.close();
  }
});
