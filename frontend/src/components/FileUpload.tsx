import React, { useState } from 'react';
import { FileText, FileUp, Image as ImageIcon } from 'lucide-react';

interface FileUploadProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  accept?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  file,
  onFileSelect,
  accept = '.pdf,.png,.jpg,.jpeg,.txt',
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleChange = (selected: File | null) => {
    onFileSelect(selected);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (selected && selected.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selected));
    }
  };

  return (
    <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/70 rounded-2xl p-6 text-center transition bg-slate-900/40 space-y-3">
      <FileUp className="w-10 h-10 text-blue-400 mx-auto" />
      <div>
        <p className="text-sm font-medium text-white">
          {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : 'Drag & drop or browse Offer Letter'}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Supports PDF, PNG, JPG, or TXT. Fingerprinted with SHA-256 & encrypted with AES-256-GCM.
        </p>
      </div>
      <input
        type="file"
        accept={accept}
        onChange={(e) => handleChange(e.target.files?.[0] || null)}
        className="text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
      />
      {previewUrl && (
        <div className="pt-3 flex flex-col items-center">
          <div className="text-xs text-slate-400 flex items-center gap-1 mb-2">
            <ImageIcon className="w-3.5 h-3.5" /> Image Preview
          </div>
          <img src={previewUrl} alt="Offer preview" className="max-h-48 rounded-xl border border-slate-700 object-contain" />
        </div>
      )}
      {file && !previewUrl && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 text-xs text-blue-300">
          <FileText className="w-4 h-4" /> Ready for OCR & AI verification
        </div>
      )}
    </div>
  );
};
