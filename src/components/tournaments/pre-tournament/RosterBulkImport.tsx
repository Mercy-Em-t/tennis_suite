'use client';

import React, { useState } from 'react';
import Papa from 'papaparse';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { type CsvPreviewRow, validateRosterRows } from '@/lib/tournaments/rosterImport';

interface RosterBulkImportProps {
  tournament: any;
  mutate: () => void;
}

export function RosterBulkImport({ tournament, mutate }: RosterBulkImportProps) {
  const [uploading, setUploading] = useState(false);
  const [csvPreviewData, setCsvPreviewData] = useState<CsvPreviewRow[]>([]);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [importPaymentStatus, setImportPaymentStatus] = useState<'REGISTERED' | 'PENDING_PAYMENT'>(
    'REGISTERED'
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const processRows = (rows: Record<string, any>[]) => {
      const previewRows = validateRosterRows(rows, tournament.teams || []);
      setCsvPreviewData(previewRows);
      setIsPreviewMode(true);
      e.target.value = '';
    };

    if (file.name.endsWith('.xlsx')) {
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet) as Record<string, any>[];
      processRows(rows);
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          processRows(results.data as Record<string, any>[]);
        },
      });
    }
  };

  const confirmUpload = async () => {
    const validRows = csvPreviewData.filter((r) => r.status === 'Valid').map((r) => r.original);
    if (validRows.length === 0) {
      alert('No valid rows to upload.');
      setIsPreviewMode(false);
      return;
    }

    setUploading(true);
    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: validRows, paymentStatus: importPaymentStatus }),
      });
      const resData = await res.json();
      if (resData.success) {
        alert(`Successfully ingested ${resData.count} franchises!`);
        mutate();
        setIsPreviewMode(false);
      } else {
        alert(`Ingestion Error: ${resData.error}`);
      }
    } catch {
      alert('A network error occurred during ingestion.');
    } finally {
      setUploading(false);
    }
  };

  const validCount = csvPreviewData.filter((r) => r.status === 'Valid').length;
  const invalidCount = csvPreviewData.filter((r) => r.status === 'Invalid').length;

  return (
    <div style={{ marginBottom: '24px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <h4 style={{ color: '#fff', fontSize: '1rem', fontWeight: 600, margin: 0 }}>
          Roster Bulk Ingestion
        </h4>
        <a
          href="/app/guides/csv-import"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#58a6ff', fontSize: '0.85rem', textDecoration: 'none' }}
        >
          View Ingestion Guide
        </a>
      </div>

      {!isPreviewMode ? (
        <>
          <p style={{ color: '#8b949e', fontSize: '0.875rem', marginBottom: '12px' }}>
            Required: Team Name, Player 1 Name, Player 1 Email, Category, etc.
          </p>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <Button
              variant="secondary"
              onClick={() => window.open(`/api/tournaments/${tournament.id}/template`, '_blank')}
            >
              Download Smart Template (.xlsx)
            </Button>
            <label
              style={{
                display: 'inline-block',
                padding: '10px 18px',
                background: 'rgba(88,166,255,0.08)',
                border: '1px dashed rgba(88,166,255,0.4)',
                color: '#58a6ff',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              Upload File (.xlsx or .csv)
              <input
                type="file"
                accept=".csv, .xlsx"
                onChange={handleFileUpload}
                disabled={uploading}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </>
      ) : (
        <div
          style={{
            background: '#0d1117',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}
          >
            <h4 style={{ margin: 0, color: '#fff' }}>CSV Import Preview</h4>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Badge variant="success">{validCount} Valid</Badge>
              <Badge variant="default">{invalidCount} Invalid</Badge>
            </div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.02)',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '16px',
              border: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <h5 style={{ margin: '0 0 12px', color: '#fff', fontSize: '0.95rem' }}>
              Payment Status for this Batch
            </h5>
            <div style={{ display: 'flex', gap: '16px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  color: importPaymentStatus === 'REGISTERED' ? '#fff' : '#8b949e',
                  fontSize: '0.9rem',
                }}
              >
                <input
                  type="radio"
                  name="paymentStatus"
                  value="REGISTERED"
                  checked={importPaymentStatus === 'REGISTERED'}
                  onChange={() => setImportPaymentStatus('REGISTERED')}
                  style={{ accentColor: '#58a6ff' }}
                />
                Mark as Fully Paid (Offline)
              </label>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  color: importPaymentStatus === 'PENDING_PAYMENT' ? '#fff' : '#8b949e',
                  fontSize: '0.9rem',
                }}
              >
                <input
                  type="radio"
                  name="paymentStatus"
                  value="PENDING_PAYMENT"
                  checked={importPaymentStatus === 'PENDING_PAYMENT'}
                  onChange={() => setImportPaymentStatus('PENDING_PAYMENT')}
                  style={{ accentColor: '#58a6ff' }}
                />
                Require Online Payment (Pending)
              </label>
            </div>
          </div>

          <div
            style={{
              maxHeight: '300px',
              overflowY: 'auto',
              marginBottom: '16px',
              border: '1px solid rgba(255,255,255,0.05)',
              borderRadius: '6px',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '0.85rem',
                color: '#c9d1d9',
              }}
            >
              <thead
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                }}
              >
                <tr>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Row
                  </th>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Team
                  </th>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Player 1
                  </th>
                  <th style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    Status / Errors
                  </th>
                </tr>
              </thead>
              <tbody>
                {csvPreviewData.map((row) => (
                  <tr
                    key={row.index}
                    style={{
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                      background: row.status === 'Invalid' ? 'rgba(255,123,114,0.05)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '8px 12px' }}>{row.index + 1}</td>
                    <td style={{ padding: '8px 12px', fontWeight: 600, color: '#fff' }}>
                      {row.teamName || '-'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {row.p1Name}{' '}
                      <span style={{ color: '#8b949e' }}>
                        {row.p1Email ? `(${row.p1Email})` : ''}
                      </span>
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {row.status === 'Valid' ? (
                        <span style={{ color: '#3fb950', fontWeight: 600 }}>Valid</span>
                      ) : (
                        <div style={{ color: '#ff7b72', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {row.errors.map((err, i) => (
                            <span key={i}>• {err}</span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <Button variant="secondary" onClick={() => setIsPreviewMode(false)} disabled={uploading}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={confirmUpload}
              disabled={uploading || validCount === 0}
            >
              {uploading ? 'Processing...' : `Confirm & Upload ${validCount} Valid Rows`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
