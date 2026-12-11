"use client";

import { useCallback, useEffect, useState } from "react";
import {
  castSuperlativeBallot,
  createCategory,
  deleteCategory,
  fetchSuperlatives,
  nominate,
  removeNominee,
  updateCategory,
  updateSuperlativeSettings,
} from "@/lib/dashboard/superlatives";
import type { BallotVoteInput } from "@/lib/dashboard/superlatives";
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

export function useSuperlatives(memberId: string) {
  const [categories, setCategories] = useState<SuperlativeCategory[]>([]);
  const [nominationsOpen, setNominationsOpen] = useState(false);
  const [votingOpen, setVotingOpen] = useState(false);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const snapshot = await fetchSuperlatives();
      setCategories(snapshot.categories);
      setNominationsOpen(snapshot.nominationsOpen);
      setVotingOpen(snapshot.votingOpen);
      setResultsPublished(snapshot.resultsPublished);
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
    (categoryId: string, targetMemberId: string) =>
      run(
        () => nominate(categoryId, targetMemberId),
        "Unable to add that nomination."
      ),
    [run]
  );

  const submitBallot = useCallback(
    (votes: BallotVoteInput[]) =>
      run(
        () => castSuperlativeBallot(memberId, votes),
        "Unable to submit your ballot."
      ),
    [memberId, run]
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
    (categoryId: string, targetMemberId: string) =>
      run(
        () => removeNominee(categoryId, targetMemberId),
        "Unable to remove that nominee."
      ),
    [run]
  );

  const toggleNominations = useCallback(
    (open: boolean) =>
      run(
        () =>
          updateSuperlativeSettings({
            nominationsOpen: open,
            // Opening nominations pauses any active voting round so nominees stay settled.
            votingOpen: open ? false : votingOpen,
            resultsPublished: open ? false : resultsPublished,
          }),
        "Unable to change the nomination phase."
      ),
    [resultsPublished, run, votingOpen]
  );

  const toggleVoting = useCallback(
    (open: boolean) =>
      run(
        () =>
          updateSuperlativeSettings({
            // Opening voting closes nominations so the ballot cannot shift mid-vote.
            nominationsOpen: open ? false : nominationsOpen,
            votingOpen: open,
            resultsPublished: open ? false : resultsPublished,
          }),
        "Unable to change the voting session."
      ),
    [nominationsOpen, resultsPublished, run]
  );

  const toggleResultsPublished = useCallback(
    (published: boolean) =>
      run(
        () =>
          updateSuperlativeSettings({
            nominationsOpen: published ? false : nominationsOpen,
            votingOpen: published ? false : votingOpen,
            resultsPublished: published,
          }),
        "Unable to update results visibility."
      ),
    [nominationsOpen, run, votingOpen]
  );

  return {
    categories,
    nominationsOpen,
    votingOpen,
    resultsPublished,
    loading,
    saving,
    error,
    refresh,
    nominateMember,
    submitBallot,
    addCategory,
    editCategory,
    removeCategory,
    removeNomineeFromCategory,
    toggleNominations,
    toggleVoting,
    toggleResultsPublished,
  };
}
