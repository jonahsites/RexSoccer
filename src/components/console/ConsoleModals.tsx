import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Video,
  Check,
  Loader2,
  Plus,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff,
  LayoutTemplate,
  Sparkles,
} from 'lucide-react';
import { auth } from '../../firebase';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { BUILT_IN_PAGES, PAGE_TEMPLATES } from '../../data/defaultSiteContent';
import { BuiltInPageId, CustomPage, PageTemplateId } from '../../types/siteContent';

interface UploadedFileEntry {
  name: string;
  url: string;
  size: number;
  createdAt: number;
}

export const TextEditorModal: React.FC = () => {
  const { textEditorRequest, closeTextEditor } = useSiteContent();
  const [draftValue, setDraftValue] = useState('');

  useEffect(() => {
    if (textEditorRequest) {
      setDraftValue(textEditorRequest.value);
    }
  }, [textEditorRequest]);

  if (!textEditorRequest) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    textEditorRequest.onSave(draftValue);
    closeTextEditor();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-ice-blue font-bold">
              Edit Text
            </p>
            <h3 className="text-lg font-black text-white uppercase tracking-tight">
              {textEditorRequest.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeTextEditor}
            className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {textEditorRequest.multiline ? (
            <textarea
              value={draftValue}
              onChange={(e) => setDraftValue(e.target.value)}
              rows={5}
              autoFocus
              className="w-full rounded-2xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none resize-y"
            />
          ) : (
            <input
              type="text"
              value={draftValue}
              onChange={(e) => setDraftValue(e.target.value)}
              autoFocus
              className="w-full rounded-2xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
            />
          )}

          {textEditorRequest.hint && (
            <p className="text-[11px] text-white/50">{textEditorRequest.hint}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeTextEditor}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold uppercase tracking-widest transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-ice-blue hover:bg-white text-black text-xs font-black uppercase tracking-widest transition-colors inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Apply Change
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ImageEditorModal: React.FC = () => {
  const { imageEditorRequest, closeImageEditor } = useSiteContent();
  const [urlInput, setUrlInput] = useState('');
  const [mediaMode, setMediaMode] = useState<'image' | 'video'>('image');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedLibrary, setUploadedLibrary] = useState<UploadedFileEntry[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!imageEditorRequest) return;
    const initialMode = imageEditorRequest.mediaType || 'image';
    setMediaMode(initialMode);
    setUrlInput(
      initialMode === 'video'
        ? imageEditorRequest.videoUrl || ''
        : imageEditorRequest.src || ''
    );
    setUploadError(null);

    const loadUploads = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      setLoadingLibrary(true);
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch('/api/uploads', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { files?: UploadedFileEntry[] };
          setUploadedLibrary(data.files || []);
        }
      } catch {
        // Ignore non-fatal listing failure
      } finally {
        setLoadingLibrary(false);
      }
    };
    loadUploads();
  }, [imageEditorRequest]);

  if (!imageEditorRequest) return null;

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setUploadError('Please upload a PNG, JPG, WEBP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be 5 MB or smaller.');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setUploadError('Please sign in again to upload images.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      const token = await currentUser.getIdToken();
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'File upload server is unavailable on static hosting. Paste an external image URL below or upload from your AI Studio preview URL.'
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setMediaMode('image');
      setUrlInput(data.url);
      setUploadedLibrary((prev) => [
        { name: data.name, url: data.url, size: data.size, createdAt: Date.now() },
        ...prev,
      ]);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned) return;
    if (!/^(\/|https?:\/\/)/i.test(cleaned)) {
      setUploadError('Please enter an http://, https://, or / relative media URL.');
      return;
    }
    if (imageEditorRequest.allowVideo && imageEditorRequest.onSaveMedia) {
      imageEditorRequest.onSaveMedia(mediaMode, cleaned);
    } else {
      imageEditorRequest.onSave(cleaned);
    }
    closeImageEditor();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-ice-blue font-bold">
              Media Manager
            </p>
            <h3 className="text-lg font-black text-white uppercase tracking-tight">
              {imageEditorRequest.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeImageEditor}
            className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-6 space-y-6 overflow-y-auto">
          {imageEditorRequest.allowVideo && (
            <div className="flex items-center gap-2 p-1 rounded-xl bg-zinc-900 border border-white/10 w-fit">
              <button
                type="button"
                onClick={() => {
                  setMediaMode('image');
                  setUrlInput(imageEditorRequest.src || '');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                  mediaMode === 'image' ? 'bg-ice-blue text-black' : 'text-white/60 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaMode('video');
                  setUrlInput(imageEditorRequest.videoUrl || '');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors ${
                  mediaMode === 'video' ? 'bg-ice-blue text-black' : 'text-white/60 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" /> Video
              </button>
            </div>
          )}

          {/* Upload Zone */}
          {mediaMode === 'image' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => handleFileSelected(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelected(e.dataTransfer.files?.[0] || null);
                }}
                className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-ice-blue/40 hover:border-ice-blue bg-ice-blue/5 hover:bg-ice-blue/10 transition-all flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-7 h-7 text-ice-blue animate-spin" />
                    <span className="text-xs font-bold uppercase tracking-widest text-ice-blue">
                      Uploading image...
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-7 h-7 text-ice-blue" />
                    <span className="text-xs font-black uppercase tracking-widest text-white">
                      Click or Drop Image to Upload
                    </span>
                    <span className="text-[11px] text-white/50">
                      PNG, JPG, WEBP, GIF up to 5 MB
                    </span>
                  </>
                )}
              </button>
              {uploadError && (
                <p className="mt-2 text-xs text-red-400 font-medium">{uploadError}</p>
              )}
            </div>
          )}

          {/* URL Input */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-white/60 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-ice-blue" />
              {mediaMode === 'video' ? 'Video URL' : 'Image URL (or uploaded path)'}
            </label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://... or /uploads/..."
              className="w-full rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
            />
          </div>

          {/* Preview */}
          {urlInput && mediaMode === 'image' && (
            <div className="rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 max-h-48 flex items-center justify-center">
              <img
                src={urlInput}
                alt="Preview"
                className="max-h-48 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          {/* Previously Uploaded Library */}
          {mediaMode === 'image' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-white/50">
                  Uploaded Media Library
                </span>
                {loadingLibrary && <Loader2 className="w-3.5 h-3.5 text-white/40 animate-spin" />}
              </div>
              {uploadedLibrary.length === 0 ? (
                <p className="text-xs text-white/35">
                  No uploaded images yet. Upload an image above to save it here.
                </p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-36 overflow-y-auto pr-1">
                  {uploadedLibrary.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => setUrlInput(item.url)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                        urlInput === item.url
                          ? 'border-ice-blue scale-[0.98]'
                          : 'border-white/10 hover:border-white/40'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={closeImageEditor}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 text-xs font-bold uppercase tracking-widest transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!urlInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-ice-blue hover:bg-white disabled:opacity-40 text-black text-xs font-black uppercase tracking-widest transition-colors inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Use Media
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const PagesManagerModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  currentPage: string;
  onSelectPage: (pageId: string) => void;
}> = ({ isOpen, onClose, currentPage, onSelectPage }) => {
  const {
    draftConfig,
    updateDraftContent,
    hideBuiltInPage,
    restoreBuiltInPage,
    addCustomPage,
    updateCustomPage,
    removeCustomPage,
  } = useSiteContent();

  const [newPageTitle, setNewPageTitle] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<PageTemplateId>('programs');
  const [showInNav, setShowInNav] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreatePage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = newPageTitle.trim();
    if (!cleanedTitle) {
      setCreateError('Please enter a page name.');
      return;
    }

    const baseSlug = cleanedTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const slug = baseSlug || `page-${Date.now()}`;

    const reserved = new Set([
      ...BUILT_IN_PAGES.map((p) => p.id as string),
      ...draftConfig.customPages.map((p) => p.id),
      'console',
      'contact',
    ]);
    const uniqueId = reserved.has(slug) ? `${slug}-${Date.now().toString().slice(-4)}` : slug;

    const templateMeta = PAGE_TEMPLATES.find((t) => t.id === selectedTemplate) || PAGE_TEMPLATES[0];
    const newPage: CustomPage = {
      id: uniqueId,
      navLabel: cleanedTitle,
      showInNav,
      template: selectedTemplate,
      data: templateMeta.createDefaultData(cleanedTitle),
    };

    addCustomPage(newPage);
    setNewPageTitle('');
    setCreateError(null);
    onSelectPage(uniqueId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-zinc-950 border border-white/15 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-ice-blue font-bold">
              Site Architecture
            </p>
            <h3 className="text-xl font-black text-white uppercase tracking-tight">
              Pages &amp; Templates
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8">
          {/* Existing Pages */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Built-in Pages */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-widest text-white/60">
                Built-in Pages
              </h4>
              <div className="space-y-2">
                {BUILT_IN_PAGES.map((page) => {
                  const isHidden = draftConfig.hiddenPages.includes(page.id);
                  const label = draftConfig.content.navbar.pageLabels[page.id] || page.defaultLabel;
                  const isActive = currentPage === page.id;

                  return (
                    <div
                      key={page.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                        isHidden
                          ? 'bg-zinc-900/30 border-white/5 opacity-55'
                          : isActive
                          ? 'bg-ice-blue/10 border-ice-blue/50'
                          : 'bg-zinc-900/80 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <input
                          type="text"
                          value={label}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateDraftContent((prev) => ({
                              ...prev,
                              navbar: {
                                ...prev.navbar,
                                pageLabels: {
                                  ...prev.navbar.pageLabels,
                                  [page.id]: val,
                                },
                              },
                            }));
                          }}
                          className="bg-transparent border-b border-transparent focus:border-ice-blue text-sm font-bold text-white outline-none w-28 truncate"
                          aria-label={`${page.defaultLabel} nav label`}
                        />
                        <span className="text-[10px] font-mono text-white/35">/{page.id}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isHidden && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectPage(page.id);
                              onClose();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-ice-blue hover:text-black text-[10px] font-black uppercase tracking-wider transition-colors"
                          >
                            Edit
                          </button>
                        )}
                        {page.removable && (
                          isHidden ? (
                            <button
                              type="button"
                              onClick={() => restoreBuiltInPage(page.id as BuiltInPageId)}
                              className="px-2.5 py-1 rounded-lg bg-ice-blue/15 hover:bg-ice-blue text-ice-blue hover:text-black text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                hideBuiltInPage(page.id as BuiltInPageId);
                                if (currentPage === page.id) onSelectPage('home');
                              }}
                              className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-colors"
                              title={`Remove ${label} page`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Template Pages */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-widest text-white/60">
                Custom Pages ({draftConfig.customPages.length})
              </h4>
              {draftConfig.customPages.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-white/10 text-center text-xs text-white/40">
                  No custom pages added yet. Create one below using any template.
                </div>
              ) : (
                <div className="space-y-2">
                  {draftConfig.customPages.map((cp) => (
                    <div
                      key={cp.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                        currentPage === cp.id
                          ? 'bg-ice-blue/10 border-ice-blue/50'
                          : 'bg-zinc-900/80 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <input
                          type="text"
                          value={cp.navLabel}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateCustomPage(cp.id, (prev) => ({ ...prev, navLabel: val }));
                          }}
                          className="bg-transparent border-b border-transparent focus:border-ice-blue text-sm font-bold text-white outline-none w-28 truncate"
                        />
                        <span className="text-[10px] font-mono text-ice-blue/70 uppercase">
                          {cp.template}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateCustomPage(cp.id, (prev) => ({
                              ...prev,
                              showInNav: !prev.showInNav,
                            }))
                          }
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/60 hover:text-white"
                          title={cp.showInNav ? 'Shown in Nav (click to hide)' : 'Hidden from Nav'}
                        >
                          {cp.showInNav ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPage(cp.id);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-ice-blue hover:text-black text-[10px] font-black uppercase tracking-wider transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            removeCustomPage(cp.id);
                            if (currentPage === cp.id) onSelectPage('home');
                          }}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-colors"
                          title="Delete page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Add New Page from Template */}
          <form onSubmit={handleCreatePage} className="pt-6 border-t border-white/10 space-y-5">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-ice-blue" />
              <h4 className="text-sm font-black uppercase tracking-widest text-white">
                Add New Page from Template
              </h4>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PAGE_TEMPLATES.map((tpl) => {
                const selected = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-ice-blue/15 border-ice-blue shadow-[0_0_25px_rgba(125,211,252,0.18)]'
                        : 'bg-zinc-900/70 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black uppercase tracking-wider text-white">
                        {tpl.name}
                      </span>
                      {selected && <Sparkles className="w-3.5 h-3.5 text-ice-blue" />}
                    </div>
                    <p className="text-[11px] text-white/50 leading-relaxed">{tpl.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                value={newPageTitle}
                onChange={(e) => {
                  setNewPageTitle(e.target.value);
                  setCreateError(null);
                }}
                placeholder="Page name (e.g. Goalkeepers, Clinics, Highlights)"
                className="flex-1 rounded-xl bg-zinc-900 border border-white/15 focus:border-ice-blue px-4 py-3 text-sm text-white outline-none"
              />
              <label className="inline-flex items-center gap-2 text-xs text-white/70 px-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInNav}
                  onChange={(e) => setShowInNav(e.target.checked)}
                  className="accent-ice-blue"
                />
                Show in Menu
              </label>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-ice-blue hover:bg-white text-black text-xs font-black uppercase tracking-widest inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create Page
              </button>
            </div>
            {createError && <p className="text-xs text-red-400">{createError}</p>}
          </form>
        </div>
      </div>
    </div>
  );
};
