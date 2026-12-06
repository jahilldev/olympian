import { useCallback, useEffect, useState } from 'preact/hooks';
import { MODEL_POLL_INTERVAL_MS, MODEL_STORAGE_KEY, type ModelOverview } from '../model';
import { getModelOverview } from '../service';
import { cloudModel } from '../utility/model';

/**
 * The models the assistant can answer with and the one this device has chosen. The choice is
 * kept on the device and goes with each message; no choice means the assistant's default.
 */
export function useModel() {
  const [overview, setOverview] = useState<ModelOverview | null>(null);
  const [chosenModel, setChosenModel] = useState<string | null>(() =>
    localStorage.getItem(MODEL_STORAGE_KEY),
  );

  const refresh = useCallback(async () => {
    const { data } = await getModelOverview().catch(() => ({ data: undefined }));

    if (data) {
      setOverview(data);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    }, MODEL_POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [refresh]);

  const choose = useCallback(
    (modelId: string) => {
      const isDefault = modelId === overview?.default;

      if (isDefault) {
        localStorage.removeItem(MODEL_STORAGE_KEY);
      } else {
        localStorage.setItem(MODEL_STORAGE_KEY, modelId);
      }

      setChosenModel(isDefault ? null : modelId);
    },
    [overview],
  );

  // A model the server no longer offers cannot answer, so the choice falls back to the default.
  const offered =
    !overview ||
    overview.models.some((model) => model.id === chosenModel) ||
    cloudModel(overview, chosenModel) !== null;

  return {
    overview,
    activeModel: (offered ? chosenModel : null) ?? overview?.default ?? null,
    choose,
    refresh,
  };
}
