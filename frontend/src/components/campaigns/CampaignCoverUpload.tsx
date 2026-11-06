'use client';

import { ImagePlus, X } from 'lucide-react';

export function CampaignCoverUpload({ value, disabled, onChange, onError }: {
  value: string;
  disabled: boolean;
  onChange: (file: File | null, preview: string) => void;
  onError: (message: string) => void;
}) {
  const selectFile = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      onError('Selecione uma imagem PNG, JPEG, WebP ou GIF de até 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(file, reader.result);
    };
    reader.onerror = () => onError('Não foi possível ler a imagem selecionada.');
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <label htmlFor="campaign-cover" className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#e0e3e5] p-4 text-center hover:border-[#b70011]"
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          if (!disabled && event.dataTransfer.files[0]) selectFile(event.dataTransfer.files[0]);
        }}>
        {value ? <div role="img" aria-label="Prévia da capa" className="aspect-[2.1/1] w-full rounded-lg bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url("${value}")` }} /> : <ImagePlus className="size-6 text-[#b70011]" />}
        <span className="text-xs font-semibold text-[#667085]">{value ? 'Clique para trocar a imagem' : 'Arraste uma imagem ou clique para selecionar'}</span>
        <span className="text-xs text-[#667085]">PNG, JPEG, WebP ou GIF, até 2 MB</span>
        <span className="text-xs text-[#667085]">A alteração da capa é aplicada ao salvar a campanha.</span>
        <input id="campaign-cover" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={disabled} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) selectFile(file);
        }} />
      </label>
      {value && <button type="button" disabled={disabled} onClick={() => onChange(null, '')} className="inline-flex items-center gap-1 text-sm font-semibold text-[#b70011] disabled:opacity-50"><X className="size-4" /> Remover imagem</button>}
    </div>
  );
}
