import type { ModelSelection, ProviderInstanceId } from "@t3tools/contracts";
import { createModelSelection } from "@t3tools/shared/model";
import type { ProviderInstanceEntry } from "../../providerInstances";
import type { ModelEsque } from "./providerIconUtils";

type Candidate = Pick<ProviderInstanceEntry, "instanceId" | "driverKind" | "displayName">;
type ModelOption = Pick<ModelEsque, "slug" | "isDefault" | "isUnavailable">;

export function selectDualAgentModels(
  entries: ReadonlyArray<Candidate>,
  modelsByInstance: ReadonlyMap<ProviderInstanceId, ReadonlyArray<ModelOption>>,
  currentSelections: ReadonlyArray<ModelSelection>,
  isModelBlocked: (instanceId: ProviderInstanceId, slug: string) => boolean,
): readonly [ModelSelection, ModelSelection] | null {
  const selectFor = (matches: (entry: Candidate) => boolean) => {
    const candidates = entries.filter(matches);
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

  const dsh = selectFor(
    (entry) =>
      entry.driverKind === "acpRegistry" &&
      /\bdsh\b|\bdeepseek[\s_-]+harness\b/i.test(entry.displayName + " " + entry.instanceId),
  );
  const openCode = selectFor((entry) => entry.driverKind === "opencode");
  return dsh && openCode ? [dsh, openCode] : null;
}
