import type { ModelSelection, ProviderInstanceId } from "@t3tools/contracts";
import { createModelSelection } from "@t3tools/shared/model";
import type { ProviderInstanceEntry } from "../../providerInstances";
import type { ModelEsque } from "./providerIconUtils";

type Candidate = Pick<ProviderInstanceEntry, "instanceId" | "driverKind" | "displayName">;
type ModelOption = Pick<ModelEsque, "slug" | "isDefault" | "isUnavailable">;
export type DualAgentKind = "dsh" | "opencode" | "codex";

export function selectDualAgentModels(
  entries: ReadonlyArray<Candidate>,
  modelsByInstance: ReadonlyMap<ProviderInstanceId, ReadonlyArray<ModelOption>>,
  currentSelections: ReadonlyArray<ModelSelection>,
  isModelBlocked: (instanceId: ProviderInstanceId, slug: string) => boolean,
  pair: readonly [DualAgentKind, DualAgentKind] = ["dsh", "opencode"],
): readonly [ModelSelection, ModelSelection] | null {
  const selectFor = (kind: DualAgentKind) => {
    const candidates = entries.filter((entry) =>
      kind === "dsh"
        ? entry.driverKind === "acpRegistry" &&
          /\bdsh\b|\bdeepseek[\s_-]+harness\b/i.test(entry.displayName + " " + entry.instanceId)
        : entry.driverKind === kind,
    );
    const usableModels = (instanceId: ProviderInstanceId) =>
      (modelsByInstance.get(instanceId) ?? []).filter(
        (model) => !model.isUnavailable && !isModelBlocked(instanceId, model.slug),
      );

    const current = currentSelections.find(
      (selection) =>
        candidates.some((entry) => entry.instanceId === selection.instanceId) &&
        usableModels(selection.instanceId).some((model) => model.slug === selection.model),
    );
    if (current) return current;

    for (const { instanceId } of candidates) {
      const models = usableModels(instanceId);
      const model = models.find((option) => option.isDefault) ?? models[0];
      if (model) return createModelSelection(instanceId, model.slug);
    }
    return null;
  };

  if (pair[0] === pair[1]) return null;
  const first = selectFor(pair[0]);
  const second = selectFor(pair[1]);
  return first && second ? [first, second] : null;
}
