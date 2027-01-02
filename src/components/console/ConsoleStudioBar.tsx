import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ExternalLink,
  FileSignature,
  Layers,
  Loader2,
  LogOut,
  Pencil,
  RotateCcw,
  Save,
  ShieldAlert,
  Undo2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { BUILT_IN_PAGES } from '../../data/defaultSiteContent';
import { ImageEditorModal, PagesManagerModal, TextEditorModal } from './ConsoleModals';
import { SignedContractsModal } from './SignedContractsModal';

export const ConsoleGateAndStudio: React.FC<{
  currentPage: string;
  onSelectPage: (pageId: string) => void;
  onExitConsole: () => void;
}> = ({ currentPage, onSelectPage, onExitConsole }) => {
  const { user, loading, isAdmin, login, loginWithEmail, logout } = useFirebase();
  const {
    draftConfig,
    isEditMode,
    setIsEditMode,
    hasUnsavedChanges,
    isPublishing,
    publishError,
    lastPublishedAt,
    publishChanges,
    discardChanges,
    resetToDefaults,
  } = useSiteContent();

  const [showPagesModal, setShowPagesModal] = useState(false);
  const [showWaiversModal, setShowWaiversModal] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [justPublished, setJustPublished] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAuth(true);
    setAuthErr(null);
    try {
      await loginWithEmail(email, password);
    } catch (err: any) {
      setAuthErr(err?.message || 'Sign-in failed. Verify your email and password.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handlePublish = async () => {
    const ok = await publishChanges();
    if (ok) {
      setJustPublished(true);
      setTimeout(() => setJustPublished(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[150] bg-black flex flex-col items-center justify-center gap-4 text-white">
        <Loader2 className="w-8 h-8 text-ice-blue animate-spin" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-white/50">
          Loading REX Console...
        </p>
      </div>
    );
  }

  // Gate: Must be signed in as admin
  if (!user || !isAdmin) {
    return (
      <div className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-zinc-950 border border-white/15 p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.35em] text-ice-blue block">
              REX WEBSITE CONSOLE
            </span>
            <h1 className="text-3xl font-black text-white uppercase tracking-tight">
              Admin Sign-In
            </h1>
            <p className="text-xs text-white/50">
              Sign in with an authorized admin account to edit text, upload images, and manage pages.
            </p>
          </div>

          {user && !isAdmin && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 shrink-0 text-red-400" />
              <div className="space-y-2">
                <p>
                  {!user.emailVerified ? (
                    <>
                      Signed in as <span className="font-bold text-white">{user.email}</span>, but this email address is not verified. Use <span className="font-bold text-white">Continue with Google</span> or verify your email for admin access.
                    </>
                  ) : (
                    <>
                      Signed in as <span className="font-bold text-white">{user.email}</span>, which does not have admin permissions.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={logout}
                  className="text-[11px] font-black uppercase tracking-wider text-ice-blue hover:underline"
                >
                  Sign out &amp; switch account
                </button>
              </div>
            </div>
          )}

          {authErr && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 text-center">
              {authErr}
            </div>
          )}

          <button
            type="button"
            onClick={login}
            className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-ice-blue text-black font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 transition-colors cursor-pointer"
          >
            <img src="https://www.google.com/favicon.ico" alt="" className="w-4 h-4" />
            Continue with Google
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">or</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              required
              className="w-full rounded-xl bg-zinc-900 border border-white/10 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="w-full rounded-xl bg-zinc-900 border border-white/10 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
            />
            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-black uppercase tracking-widest transition-colors"
            >
              {submittingAuth ? 'Signing in...' : 'Sign In with Email'}
            </button>
          </form>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={onExitConsole}
              className="text-xs text-white/40 hover:text-white uppercase tracking-widest font-bold"
            >
              ← Return to Live Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visiblePages = [
    ...BUILT_IN_PAGES.filter((p) => !draftConfig.hiddenPages.includes(p.id)).map((p) => ({
      id: p.id as string,
      label: draftConfig.content.navbar.pageLabels[p.id] || p.defaultLabel,
    })),
    ...draftConfig.customPages.map((cp) => ({
      id: cp.id,
      label: cp.navLabel,
    })),
  ];

  const activePageLabel = visiblePages.find((p) => p.id === currentPage)?.label || currentPage;

  return (
    <>
      {/* Floating Studio Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[95] w-[96vw] max-w-5xl">
        <div className="rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-ice-blue/40 shadow-[0_20px_60px_rgba(0,0,0,0.9)] px-4 py-3">
          {dockCollapsed ? (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-ice-blue animate-pulse" />
                <span className="text-[11px] font-black uppercase tracking-widest text-white">
                  REX Console ({activePageLabel})
                </span>
                {hasUnsavedChanges && (
                  <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase">
                    Unsaved
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {hasUnsavedChanges && (
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={handlePublish}
                    className="px-3 py-1.5 rounded-lg bg-ice-blue text-black text-[10px] font-black uppercase tracking-widest"
                  >
                    {isPublishing ? 'Publishing...' : 'Publish'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDockCollapsed(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  title="Expand Console Toolbar"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Left: Mode, Page Selector & Pages/Templates */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ice-blue/15 border border-ice-blue/30 text-ice-blue text-[10px] font-mono font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-ice-blue animate-pulse" />
                  /console
                </span>

                <select
                  value={currentPage}
                  onChange={(e) => onSelectPage(e.target.value)}
                  className="rounded-lg bg-zinc-900 border border-white/15 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-ice-blue"
                  aria-label="Current Page"
                >
                  {visiblePages.map((p) => (
                    <option key={p.id} value={p.id}>
                      Page: {p.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowPagesModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-ice-blue" />
                  Pages &amp; Templates
                </button>

                <button
                  type="button"
                  onClick={() => setShowWaiversModal(true)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileSignature className="w-3.5 h-3.5 text-ice-blue" />
                  Waivers
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditMode(!isEditMode)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                    isEditMode
                      ? 'bg-ice-blue/20 border-ice-blue/50 text-ice-blue'
                      : 'bg-zinc-900 border-white/15 text-white/60 hover:text-white'
                  }`}
                >
                  {isEditMode ? (
                    <>
                      <Pencil className="w-3.5 h-3.5" /> Editing On
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </>
                  )}
                </button>
              </div>

              {/* Right: Status, Discard, Publish, View Live, Logout */}
              <div className="flex flex-wrap items-center gap-2">
                {justPublished && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> Live site updated!
                  </span>
                )}
                {publishError && (
                  <span className="text-[11px] font-bold text-red-400 max-w-xs truncate">
                    {publishError}
                  </span>
                )}

                {hasUnsavedChanges && (
                  <button
                    type="button"
                    onClick={discardChanges}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                    title="Discard unpublished edits"
                  >
                    <Undo2 className="w-3.5 h-3.5" /> Discard
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-300 transition-colors cursor-pointer"
                  title="Reset draft to factory defaults"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  disabled={isPublishing || (!hasUnsavedChanges && lastPublishedAt !== null)}
                  onClick={handlePublish}
                  className="px-4 py-1.5 rounded-lg bg-ice-blue hover:bg-white disabled:opacity-50 text-black text-[11px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 transition-colors shadow-lg cursor-pointer"
                >
                  {isPublishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  {isPublishing ? 'Publishing...' : hasUnsavedChanges ? 'Publish Changes' : 'Publish Live'}
                </button>

                <button
                  type="button"
                  onClick={onExitConsole}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                  title="Exit Console and view live website"
                >
                  Live Site <ExternalLink className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/50 hover:text-white cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setDockCollapsed(true)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/50 hover:text-white cursor-pointer"
                  title="Minimize Console Toolbar"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inline Editor & Pages Modals */}
      <TextEditorModal />
      <ImageEditorModal />
      <PagesManagerModal
        isOpen={showPagesModal}
        onClose={() => setShowPagesModal(false)}
        currentPage={currentPage}
        onSelectPage={onSelectPage}
      />
      <SignedContractsModal
        isOpen={showWaiversModal}
        onClose={() => setShowWaiversModal(false)}
      />

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl bg-zinc-950 border border-white/15 p-6 space-y-5 shadow-2xl">
            <h3 className="text-lg font-black text-white uppercase tracking-tight">
              Reset Draft to Defaults?
            </h3>
            <p className="text-xs text-white/60 leading-relaxed">
              This restores your console draft back to the original REX Soccer content and removes custom pages from the draft. Click Publish afterward if you want to overwrite the live site.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-white/70 text-xs font-bold uppercase tracking-wider"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToDefaults();
                  onSelectPage('home');
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase tracking-wider"
              >
                Reset Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
