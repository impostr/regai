import { useState, useRef } from 'react';
import { Upload, FileText, X } from 'lucide-react';

export default function FileUpload({ onFile, accept = ".pdf,.docx,.txt,.png,.jpg,.jpeg" }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const inputRef = useRef(null);

  const handleFile = (f) => {
    setFile(f);
    onFile(f);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const clear = (e) => {
    e.stopPropagation();
    setFile(null);
    onFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
        dragging
          ? 'border-brand-500 bg-brand-50'
          : file
          ? 'border-emerald-300 bg-emerald-50'
          : 'border-slate-200 bg-slate-50 hover:border-brand-300 hover:bg-brand-50'
      }`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => !file && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
      />
      {file ? (
        <div className="flex items-center justify-center gap-3">
          <FileText className="w-6 h-6 text-emerald-600 flex-shrink-0" />
          <div className="text-left min-w-0">
            <p className="text-sm font-medium text-emerald-800 truncate">{file.name}</p>
            <p className="text-xs text-emerald-600">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button
            onClick={clear}
            className="ml-2 p-1 rounded-full hover:bg-emerald-200 text-emerald-600 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className={`p-3 rounded-xl ${dragging ? 'bg-brand-100' : 'bg-white'} shadow-sm`}>
            <Upload className={`w-6 h-6 ${dragging ? 'text-brand-600' : 'text-slate-400'}`} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700">
              Drop file here or <span className="text-brand-600">browse</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">PDF, DOCX, TXT, PNG, JPG up to 50 MB</p>
          </div>
        </div>
      )}
    </div>
  );
}
