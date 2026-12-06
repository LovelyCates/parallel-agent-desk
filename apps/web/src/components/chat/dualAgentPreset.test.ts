import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";
import { selectDualAgentModels } from "./dualAgentPreset";

const dsh = ProviderInstanceId.make("local-acp");
const openCode = ProviderInstanceId.make("opencode");
const other = ProviderInstanceId.make("other");
const acpDriver = ProviderDriverKind.make("acpRegistry");
const entries = [
  { instanceId: other, driverKind: acpDriver, displayName: "Another ACP agent" },
  { instanceId: dsh, driverKind: acpDriver, displayName: "DeepSeek Harness" },
  {
    instanceId: openCode,
    driverKind: ProviderDriverKind.make("opencode"),
    displayName: "OpenCode",
  },
] as const;
const models = new Map([
  [
    dsh,
    [{ slug: "offline", isUnavailable: true }, { slug: "dsh/default" }, { slug: "dsh/preferred" }],
  ],
  [openCode, [{ slug: "open/default" }, { slug: "open/alternative" }]],
  [other, [{ slug: "other/default" }]],
]);

describe("selectDualAgentModels", () => {
  it("uses one available model from each harness and keeps an existing pick", () => {
    const preferred = { instanceId: dsh, model: "dsh/preferred" };
    expect(selectDualAgentModels(entries, models, [preferred], () => false)).toEqual([
      preferred,
      { instanceId: openCode, model: "open/default" },
    ]);
  });

  it("skips unavailable models and models excluded by workspace policy", () => {
    expect(
      selectDualAgentModels(entries, models, [], (_, slug) => slug === "open/default"),
    ).toEqual([
      { instanceId: dsh, model: "dsh/default" },
      { instanceId: openCode, model: "open/alternative" },
    ]);
  });

  it("requires both agents and never substitutes another ACP agent", () => {
    expect(selectDualAgentModels([entries[0], entries[2]], models, [], () => false)).toBeNull();
  });
});
