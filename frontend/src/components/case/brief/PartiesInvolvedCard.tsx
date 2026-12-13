"use client";

import * as React from "react";
import { Check, GitMerge, Loader2, Pencil, Users, X } from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/api";
import { Badge, Button, Card, CardHeader, Input, Select, toast } from "@/components/ui";

interface PartiesInvolvedCardProps {
  briefId: string;
  parties: string[];
  editable: boolean;
  langTag: string;
  onUpdated: () => Promise<unknown>;
}

/**
 * Parties involved card shown above the case summary.
 * Advocates can rename a party or merge two names ("is same as"), which reruns downstream extraction,
 * but cannot remove a party outright.
 */
export function PartiesInvolvedCard({ briefId, parties, editable, langTag, onUpdated }: PartiesInvolvedCardProps) {
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draftName, setDraftName] = React.useState("");
  const [merging, setMerging] = React.useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const runReconcile = async (action: "rename" | "merge", sourceName: string, targetName: string) => {
    const src = sourceName.trim();
    const dst = targetName.trim();
    if (!src || !dst) return;
    if (action === "rename" && src === dst) {
      setEditing(null);
      return;
    }
    if (action === "merge" && src.toLowerCase() === dst.toLowerCase()) {
      setMerging(null);
      return;
    }

    setBusy(true);
    try {
      await apiFetch(`/api/briefs/${briefId}/parties/reconcile`, {
        method: "POST",
        body: JSON.stringify({ action, source_name: src, target_name: dst }),
        timeoutMs: 120_000,
      });
      setEditing(null);
      setMerging(null);
      await onUpdated();
      toast.success(action === "merge" ? `Merged "${src}" into "${dst}"` : `Renamed "${src}" to "${dst}"`, {
        description: "Updated across summary, brief, facts, and timeline.",
      });
    } catch (err) {
      toast.error("Couldn't update parties", { description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Users className="size-4 text-fg-muted" aria-hidden />
            <span>Parties involved</span>
            {parties.length > 0 && <Badge tone="neutral">{parties.length}</Badge>}
          </span>
        }
        actions={
          busy ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-fg-subtle">
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              Updating everywhere…
            </span>
          ) : undefined
        }
      />
      <div className="px-5 pb-4 pt-1">
        {parties.length === 0 ? (
          <p className="text-sm text-fg-subtle">No parties recorded yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {parties.map((party) => {
              const isEditing = editing === party;
              const isMerging = merging === party;
              const others = parties.filter((p) => p !== party);

              return (
                <li key={party} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  {isEditing ? (
                    <form
                      className="flex flex-1 flex-wrap items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void runReconcile("rename", party, draftName);
                      }}
                    >
                      <Input
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        disabled={busy}
                        className="h-8 max-w-xs text-sm"
                        aria-label={`Edit party name ${party}`}
                        autoFocus
                      />
                      <Button type="submit" size="xs" variant="primary" disabled={busy || !draftName.trim()}>
                        <Check /> Save
                      </Button>
                      <Button type="button" size="xs" variant="ghost" disabled={busy} onClick={() => setEditing(null)}>
                        <X /> Cancel
                      </Button>
                    </form>
                  ) : isMerging ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <span lang={langTag} className="text-sm font-medium text-fg">
                        {party}
                      </span>
                      <span className="text-xs text-fg-subtle">is same as</span>
                      <div className="min-w-[180px]">
                        <Select
                          value={mergeTarget}
                          onValueChange={setMergeTarget}
                          options={others.map((o) => ({ value: o, label: o }))}
                          placeholder="Choose party"
                        />
                      </div>
                      <Button
                        type="button"
                        size="xs"
                        variant="primary"
                        disabled={busy || !mergeTarget}
                        onClick={() => void runReconcile("merge", party, mergeTarget)}
                      >
                        <Check /> Merge
                      </Button>
                      <Button type="button" size="xs" variant="ghost" disabled={busy} onClick={() => setMerging(null)}>
                        <X /> Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <span lang={langTag} className="text-base text-fg">
                        {party}
                      </span>
                      {editable && (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => {
                              setMerging(null);
                              setEditing(party);
                              setDraftName(party);
                            }}
                          >
                            <Pencil /> Edit
                          </Button>
                          {others.length > 0 && (
                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => {
                                setEditing(null);
                                setMerging(party);
                                setMergeTarget(others[0] ?? "");
                              }}
                            >
                              <GitMerge /> Same as
                            </Button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
