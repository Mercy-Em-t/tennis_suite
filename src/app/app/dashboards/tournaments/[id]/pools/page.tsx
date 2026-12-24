'use client';

import React, { useState, use, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { DndContext, closestCorners, DragOverlay } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PoolsWorkspaceHeader } from '@/components/tournaments/pools/PoolsWorkspaceHeader';
import { PoolsFilterBar } from '@/components/tournaments/pools/PoolsFilterBar';
import { PoolsEmptyState } from '@/components/tournaments/pools/PoolsEmptyState';
import { PoolsKnockoutDraftSection } from '@/components/tournaments/pools/PoolsKnockoutDraftSection';
import {
  extractTournamentCategories,
  getAvailablePoolVersions,
  getUnassignedCategoryTeams,
  canDragPoolItem,
  computePoolDragResult,
} from '@/lib/tournaments/poolsWorkspace';
import { exportPoolsToPDF } from '@/lib/tournaments/exportPoolsPdf';
import { PoolContainer, UnassignedContainer } from './dnd-components';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function PoolsWorkspace({ params }: { params: Promise<{ id: string }> }) {
  const { id: tournamentId } = use(params);
  const { data, error, isLoading, mutate } = useSWR(
    `/api/tournaments/${tournamentId}/pools`,
    fetcher
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Open');
  const [selectedVersion, setSelectedVersion] = useState<string>('v1.0');
  const [numPools, setNumPools] = useState<number>(2);
  const [localPools, setLocalPools] = useState<any[]>([]);

  useEffect(() => {
    if (data?.tournament?.pools) {
      setLocalPools(data.tournament.pools);
    }
  }, [data]);

  const tournament = data?.tournament;
  const allCategories = useMemo(() => extractTournamentCategories(tournament), [tournament]);
  const availableVersions = useMemo(
    () => getAvailablePoolVersions(localPools, selectedCategory),
    [localPools, selectedCategory]
  );

  useEffect(() => {
    if (allCategories.length > 0 && !allCategories.includes(selectedCategory)) {
      setSelectedCategory(allCategories[0]);
    }
  }, [allCategories, selectedCategory]);

  useEffect(() => {
    if (availableVersions.length > 0 && !availableVersions.includes(selectedVersion)) {
      setSelectedVersion(availableVersions[0]);
    } else if (availableVersions.length === 0) {
      setSelectedVersion('v1.0');
    }
  }, [availableVersions, selectedVersion]);

  const visiblePools = useMemo(
    () =>
      localPools.filter((p) => p.category === selectedCategory && p.versionId === selectedVersion),
    [localPools, selectedCategory, selectedVersion]
  );

  const unassignedTeams = useMemo(
    () => getUnassignedCategoryTeams(tournament, selectedCategory, visiblePools),
    [tournament, selectedCategory, visiblePools]
  );

  const currentStatus = visiblePools.length > 0 ? visiblePools[0].status : 'ACTIVE';
  const isReadOnly = currentStatus === 'PUBLISHED';
  const isAppendOnly = currentStatus === 'COMMITTED';

  if (isLoading) {
    return <div style={{ padding: '48px', color: '#8b949e' }}>Loading Pools Workspace...</div>;
  }
  if (error || !data?.success) {
    return <div style={{ padding: '48px', color: '#f85149' }}>Failed to load pools.</div>;
  }

  if (tournament.registrationPhase === 'EARLY') {
    return (
      <div
        style={{
          padding: '48px',
          color: '#f0f6fc',
          background: '#0d1117',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <h2 style={{ fontSize: '2rem', marginBottom: '16px' }}>Registration is still Open</h2>
        <p style={{ color: '#8b949e', marginBottom: '24px' }}>
          You must close main registrations before entering the Pools Workspace.
        </p>
        <Button variant="secondary" onClick={() => window.history.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  const postPoolAction = async (
    path: string,
    successMsg?: string,
    confirmMsg?: string,
    includeBody = true
  ) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    const res = await fetch(`/api/tournaments/${tournamentId}/${path}`, {
      method: 'POST',
      headers: includeBody ? { 'Content-Type': 'application/json' } : undefined,
      body: includeBody
        ? JSON.stringify({ category: selectedCategory, versionId: selectedVersion })
        : undefined,
    });
    if (res.ok) {
      if (successMsg) alert(successMsg);
      mutate();
    } else {
      const d = await res.json();
      alert(`Error: ${d.error}`);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    const res = await fetch(`/api/tournaments/${tournamentId}/pools`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: selectedCategory, numPools }),
    });
    const d = await res.json();
    if (!d.success) alert(`Error: ${d.error}`);
    mutate();
    setGenerating(false);
  };

  const handleDeletePool = async (poolId: string) => {
    const res = await fetch(`/api/tournaments/${tournamentId}/pools/${poolId}`, {
      method: 'DELETE',
    });
    if (res.ok) mutate();
    else {
      const d = await res.json();
      alert(`Error: ${d.error}`);
    }
  };

  const handleManualSeedChange = async (poolTeamId: string, poolId: string, newSeed: number) => {
    if (isReadOnly || isAppendOnly) return;
    const nextPools = localPools.map((p) => ({
      ...p,
      poolTeams: (p.poolTeams || []).map((pt: any) => ({ ...pt })),
    }));
    const poolIndex = nextPools.findIndex((p) => p.id === poolId);
    if (poolIndex === -1) return;

    const oldIndex = nextPools[poolIndex].poolTeams.findIndex((pt: any) => pt.id === poolTeamId);
    const targetIndex = Math.max(
      0,
      Math.min(newSeed - 1, nextPools[poolIndex].poolTeams.length - 1)
    );
    if (oldIndex === -1 || oldIndex === targetIndex) return;

    nextPools[poolIndex].poolTeams = arrayMove(
      nextPools[poolIndex].poolTeams,
      oldIndex,
      targetIndex
    ).map((pt: any, i: number) => ({ ...pt, seed: i + 1 }));
    setLocalPools(nextPools);

    await fetch(`/api/tournaments/${tournamentId}/pools/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        poolId,
        poolTeams: nextPools[poolIndex].poolTeams.map((pt: any) => pt.id),
      }),
    });
    mutate();
  };

  const handleDragStart = (event: any) => {
    if (
      !canDragPoolItem(event.active.id, isReadOnly, isAppendOnly, unassignedTeams, visiblePools)
    ) {
      return;
    }
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event: any) => {
    if (isReadOnly) return;
    setActiveId(null);
    if (!event.over) return;

    const result = computePoolDragResult({
      localPools,
      visiblePools,
      unassignedTeams,
      activeIdStr: String(event.active.id),
      overIdStr: String(event.over.id),
      isAppendOnly,
    });

    if (result.kind === 'noop') return;
    if (
      result.requiresLateAssignConfirm &&
      !window.confirm(
        'Are you sure you want to commit this late player to this pool? This will permanently lock them in and generate their matches against the existing pool participants immediately. This action cannot be undone.'
      )
    ) {
      return;
    }

    setLocalPools(result.nextPools);
    if (result.kind === 'reorder' && result.reorderPayload) {
      await fetch(`/api/tournaments/${tournamentId}/pools/reorder`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.reorderPayload),
      });
    } else if (result.kind === 'move' && result.movePayload) {
      await fetch(`/api/tournaments/${tournamentId}/pools/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.movePayload),
      });
    }
    mutate();
  };

  return (
    <div
      style={{
        padding: '48px',
        color: '#f0f6fc',
        background: '#0d1117',
        minHeight: '100vh',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <PoolsWorkspaceHeader
        tournamentName={tournament.name}
        currentStatus={currentStatus}
        hasVisiblePools={visiblePools.length > 0}
        onExportPdf={() =>
          exportPoolsToPDF({
            tournamentName: tournament.name,
            category: selectedCategory,
            version: selectedVersion,
            pools: visiblePools,
          })
        }
        onApprove={() =>
          visiblePools.length > 0 &&
          postPoolAction('pools/approve', 'Draw Approved! It is now in your ACTIVE workspace.')
        }
        onReject={() =>
          visiblePools.length > 0 &&
          postPoolAction(
            'pools/reject',
            'Draw Rejected and sent back to the Referee.',
            'Are you sure you want to reject this draw and send it back to the Referee?'
          )
        }
        onPublish={() =>
          visiblePools.length > 0 &&
          postPoolAction('pools/publish', 'Draw Published! You are now in Read-Only review mode.')
        }
        onRevert={() => postPoolAction('pools/revert', 'Reverted to Draft workspace.')}
        onCommit={() =>
          postPoolAction(
            'pools/commit',
            'Snapshot Committed! You can dispatch the emails when all categories are ready.'
          )
        }
        onDispatchEmails={() =>
          postPoolAction(
            'pools/dispatch-emails',
            'Unified Draw Emails have been dispatched!',
            'This will send the unified official draw email to all participants. Ensure you have committed all desired categories. Are you sure?',
            false
          )
        }
      />

      <PoolsFilterBar
        categories={allCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        availableVersions={availableVersions}
        selectedVersion={selectedVersion}
        onSelectVersion={setSelectedVersion}
        showAwaitingApprovalBanner={
          currentStatus === 'AWAITING_APPROVAL' && visiblePools.length > 0
        }
      />

      {visiblePools.length === 0 ? (
        <PoolsEmptyState
          selectedCategory={selectedCategory}
          numPools={numPools}
          onChangeNumPools={setNumPools}
          generating={generating}
          generationLimitReached={(tournament.poolGenerationCount || 0) >= 5}
          onGenerate={handleGenerate}
        />
      ) : (
        <DndContext
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div
            style={{
              display: 'flex',
              gap: '24px',
              overflowX: 'auto',
              paddingBottom: '24px',
              opacity: isReadOnly && !isAppendOnly ? 0.7 : 1,
            }}
          >
            {(!isReadOnly || isAppendOnly) && (
              <UnassignedContainer
                unassignedIds={unassignedTeams.map((t: any) => t.id)}
                unassignedTeams={unassignedTeams}
              />
            )}

            {visiblePools.map((pool) => (
              <PoolContainer
                key={pool.id}
                pool={pool}
                onManualSeedChange={handleManualSeedChange}
                onDelete={isReadOnly ? undefined : handleDeletePool}
              />
            ))}

            {!isReadOnly && (
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Button
                  onClick={() => postPoolAction('pools/add')}
                  variant="secondary"
                  style={{
                    height: '100%',
                    minHeight: '200px',
                    border: '1px dashed #58a6ff',
                    background: 'transparent',
                  }}
                >
                  + Add Pool
                </Button>
              </div>
            )}
          </div>

          <DragOverlay>
            {activeId ? (
              <Card
                style={{
                  background: '#21262d',
                  border: '1px solid #58a6ff',
                  padding: '16px',
                  opacity: 0.8,
                }}
              >
                Moving Team...
              </Card>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {visiblePools.length > 0 && (
        <PoolsKnockoutDraftSection
          onGenerateKnockouts={() =>
            postPoolAction(
              'bracket/draft',
              'Knockout bracket drafted.',
              'This will draft placeholder knockout matches based on the current pools. Proceed?'
            )
          }
        />
      )}
    </div>
  );
}
