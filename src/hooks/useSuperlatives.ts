"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createCategory,
  deleteCategory,
  fetchSuperlatives,
  nominate,
  removeNominee,
  setNominationsOpen as setPhaseOpen,
  updateCategory,
} from "@/lib/dashboard/superlatives";
import type { SuperlativeCategory } from "@/types/dashboard";

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

export function useSuperlatives() {
  const [categories, setCategories] = useState<SuperlativeCategory[]>([]);
  const [nominationsOpen, setNominationsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const snapshot = await fetchSuperlatives();
      setCategories(snapshot.categories);
      setNominationsOpen(snapshot.nominationsOpen);
      setError(null);
    } catch (error) {
      setError(errorMessage(error, "Unable to load FYB Superlatives."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const run = useCallback(
    async (action: () => Promise<void>, fallback: string) => {
      setSaving(true);
      setError(null);
      try {
        await action();
        await refresh();
        return true;
      } catch (error) {
        setError(errorMessage(error, fallback));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [refresh]
  );

  const nominateMember = useCallback(
    (categoryId: string, memberId: string) =>
      run(
        () => nominate(categoryId, memberId),
        "Unable to add that nomination."
      ),
    [run]
  );

  const addCategory = useCallback(
    (title: string, prompt: string) =>
      run(
        () => createCategory(title, prompt),
        "Unable to create that title."
      ),
    [run]
  );

  const editCategory = useCallback(
    (id: string, title: string, prompt: string) =>
      run(
        () => updateCategory(id, title, prompt),
        "Unable to update that title."
      ),
    [run]
  );

  const removeCategory = useCallback(
    (id: string) =>
      run(() => deleteCategory(id), "Unable to delete that title."),
    [run]
  );

  const removeNomineeFromCategory = useCallback(
    (categoryId: string, memberId: string) =>
      run(
        () => removeNominee(categoryId, memberId),
        "Unable to remove that nominee."
      ),
    [run]
  );

  const toggleNominations = useCallback(
    (open: boolean) =>
      run(
        () => setPhaseOpen(open),
        "Unable to change the nomination phase."
      ),
    [run]
  );

  return {
    categories,
    nominationsOpen,
    loading,
    saving,
    error,
    refresh,
    nominateMember,
    addCategory,
    editCategory,
    removeCategory,
    removeNomineeFromCategory,
    toggleNominations,
  };
}
