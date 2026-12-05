import React from 'react';
import { ImagePlus, Pencil } from 'lucide-react';
import { useSiteContent } from '../../contexts/SiteContentContext';
import { RichAccentText } from './RichAccentText';
import { cn } from '../../lib/utils';

interface EditableTextProps {
  value: string;
  onSave: (next: string) => void;
  label: string;
  multiline?: boolean;
  hint?: string;
  className?: string;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'h4';
  richAccent?: boolean;
  accentClassName?: string;
  children?: React.ReactNode;
}

export const EditableText: React.FC<EditableTextProps> = ({
  value,
  onSave,
  label,
  multiline = false,
  hint,
  className,
  as: Tag = 'span',
  richAccent = false,
  accentClassName = 'text-ice-blue',
  children,
}) => {
  const { canEdit, openTextEditor } = useSiteContent();

  const content = children ?? (richAccent ? (
    <RichAccentText text={value} accentClassName={accentClassName} />
  ) : (
    value
  ));

  if (!canEdit) {
    return <Tag className={className}>{content}</Tag>;
  }

  return (
    <Tag
      className={cn(
        className,
        'relative group/edit cursor-pointer rounded-sm transition-all hover:outline hover:outline-2 hover:outline-dashed hover:outline-ice-blue/80 hover:outline-offset-4'
      )}
      title={`Edit: ${label}`}
      onClick={(e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        openTextEditor({
          label,
          value,
          multiline,
          hint: hint ?? (richAccent ? 'Wrap words in **double asterisks** to highlight in ice blue.' : undefined),
          onSave,
        });
      }}
    >
      {content}
      <span className="pointer-events-none opacity-0 group-hover/edit:opacity-100 transition-opacity absolute -top-5 left-0 z-40 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ice-blue text-black text-[9px] font-mono font-bold uppercase tracking-wider shadow-lg whitespace-nowrap">
        <Pencil className="w-2.5 h-2.5" /> {label}
      </span>
    </Tag>
  );
};

interface EditableImageBadgeProps {
  src: string;
  label: string;
  onSave: (nextUrl: string) => void;
  allowVideo?: boolean;
  mediaType?: 'image' | 'video';
  videoUrl?: string;
  onSaveMedia?: (mediaType: 'image' | 'video', nextUrl: string) => void;
  positionClass?: string;
}

export const EditableMediaOverlay: React.FC<EditableImageBadgeProps> = ({
  src,
  label,
  onSave,
  allowVideo,
  mediaType,
  videoUrl,
  onSaveMedia,
  positionClass = 'top-3 right-3',
}) => {
  const { canEdit, openImageEditor } = useSiteContent();

  if (!canEdit) return null;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openImageEditor({
          label,
          src,
          allowVideo,
          mediaType,
          videoUrl,
          onSave,
          onSaveMedia,
        });
      }}
      className={cn(
        'absolute z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/85 hover:bg-ice-blue text-ice-blue hover:text-black border border-ice-blue/60 text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all cursor-pointer backdrop-blur-md',
        positionClass
      )}
    >
      <ImagePlus className="w-3.5 h-3.5" />
      Edit {label}
    </button>
  );
};
