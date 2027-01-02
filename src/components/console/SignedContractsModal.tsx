import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  Download,
  ExternalLink,
  FileSignature,
  Loader2,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  SignedContractRecord,
  WAIVER_PARAGRAPHS,
  WAIVER_TITLE,
} from '../../data/waiverContent';
import { downloadContractPdf } from '../../utils/generateContractPdf';

interface SignedContractsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SignedContractsModal: React.FC<SignedContractsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [contracts, setContracts] = useState<SignedContractRecord[]>([]);
  const [selected, setSelected] = useState<SignedContractRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadContracts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = query(
        collection(db, 'signed_contracts'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const rows: SignedContractRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SignedContractRecord, 'id'>),
      }));
      setContracts(rows);
      setSelected((prev) => (prev ? rows.find((r) => r.id === prev.id) || rows[0] || null : rows[0] || null));
    } catch (err) {
      setError('Could not load signed waivers right now.');
      try {
        handleFirestoreError(err, OperationType.LIST, 'signed_contracts');
      } catch {
        // Logged by handleFirestoreError
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadContracts();
    }
  }, [isOpen, loadContracts]);

  const handleDelete = async (record: SignedContractRecord) => {
    setDeletingId(record.id);
    try {
      await deleteDoc(doc(db, 'signed_contracts', record.id));
      setContracts((prev) => prev.filter((item) => item.id !== record.id));
      if (selected?.id === record.id) {
        setSelected(null);
      }
    } catch (err) {
      setError('Could not delete waiver.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `signed_contracts/${record.id}`);
      } catch {
        // Logged by handleFirestoreError
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="w-full max-w-5xl max-h-[88vh] rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FileSignature className="w-5 h-5 text-ice-blue" />
            <div>
              <h2 className="text-base font-black uppercase tracking-wider text-white">
                Signed Waivers ({contracts.length})
              </h2>
              <p className="text-[11px] text-white/45">
                Submissions from <span className="font-mono text-white/70">/contract</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('navigatePath', { detail: '/contract' }));
                onClose();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 text-[11px] font-bold uppercase tracking-wider cursor-pointer"
            >
              Open Form <ExternalLink className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={loadContracts}
              disabled={loading}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white cursor-pointer"
              title="Refresh signed waivers"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[300px_1fr] overflow-hidden">
          {/* List */}
          <div className="border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto max-h-[220px] md:max-h-none p-3 space-y-2">
            {loading && contracts.length === 0 && (
              <div className="py-12 flex flex-col items-center gap-2 text-white/40 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-ice-blue" />
                Loading waivers...
              </div>
            )}
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}
            {!loading && !error && contracts.length === 0 && (
              <p className="py-10 text-center text-xs text-white/40">
                No signed waivers submitted yet.
              </p>
            )}
            {contracts.map((item) => {
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-ice-blue/15 border-ice-blue/50'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                  }`}
                >
                  <p className="text-sm font-bold text-white truncate">
                    {item.participantFirstName} {item.participantLastName}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[11px] font-mono text-white/50">{item.signingDate}</span>
                    {item.isMinor && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Minor
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail */}
          <div className="overflow-y-auto p-6 space-y-6">
            {!selected ? (
              <div className="h-full flex items-center justify-center text-xs text-white/40">
                Select a signed waiver to inspect details and signatures.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-ice-blue">
                      {selected.contractRef || selected.id}
                    </p>
                    <h3 className="text-2xl font-black text-white tracking-tight mt-1">
                      {selected.participantFirstName} {selected.participantLastName}
                    </h3>
                    <p className="text-xs text-white/50 mt-0.5">{WAIVER_TITLE}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadContractPdf({
                          contractRef: selected.contractRef || selected.id,
                          waiverVersion: selected.waiverVersion,
                          participantName: `${selected.participantFirstName} ${selected.participantLastName}`,
                          dateOfBirth: selected.dateOfBirth,
                          isMinor: selected.isMinor,
                          parentName: [selected.parentFirstName, selected.parentLastName]
                            .filter(Boolean)
                            .join(' '),
                          parentPhone: selected.parentPhone,
                          emergencyName: `${selected.emergencyFirstName} ${selected.emergencyLastName}`,
                          emergencyPhone: selected.emergencyPhone,
                          participantSignature: selected.participantSignature,
                          parentSignature: selected.parentSignature,
                          signingDate: selected.signingDate,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ice-blue hover:bg-white text-black text-[11px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === selected.id}
                      onClick={() => handleDelete(selected)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Date of Birth
                    </p>
                    <p className="text-white font-semibold">
                      {selected.dateOfBirth}
                      {selected.isMinor ? ' (Under 18)' : ''}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Signing Date
                    </p>
                    <p className="text-white font-semibold">{selected.signingDate}</p>
                  </div>
                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Parent / Guardian
                    </p>
                    <p className="text-white font-semibold">
                      {[selected.parentFirstName, selected.parentLastName]
                        .filter(Boolean)
                        .join(' ') || '—'}
                    </p>
                    <p className="text-xs text-white/55">{selected.parentPhone || '—'}</p>
                  </div>
                  <div className="rounded-2xl bg-black/50 border border-white/10 p-4 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Emergency Contact
                    </p>
                    <p className="text-white font-semibold">
                      {selected.emergencyFirstName} {selected.emergencyLastName}
                    </p>
                    <p className="text-xs text-white/55">{selected.emergencyPhone}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Participant Signature
                    </p>
                    {selected.participantSignature ? (
                      <div className="rounded-2xl bg-zinc-50 p-3 border border-white/10">
                        <img
                          src={selected.participantSignature}
                          alt="Participant signature"
                          className="w-full h-28 object-contain"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-white/40 italic">Not provided</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Parent/Guardian Signature
                    </p>
                    {selected.parentSignature ? (
                      <div className="rounded-2xl bg-zinc-50 p-3 border border-white/10">
                        <img
                          src={selected.parentSignature}
                          alt="Parent/guardian signature"
                          className="w-full h-28 object-contain"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-white/40 italic">Not provided</p>
                    )}
                  </div>
                </div>

                <details className="rounded-2xl bg-black/40 border border-white/10 p-4">
                  <summary className="text-xs font-bold uppercase tracking-widest text-white/60 cursor-pointer">
                    View Agreed Waiver Text ({WAIVER_PARAGRAPHS.length} clauses)
                  </summary>
                  <div className="mt-3 space-y-2.5 text-xs text-white/60 leading-relaxed">
                    {WAIVER_PARAGRAPHS.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </details>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
