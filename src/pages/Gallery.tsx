import { useState, useRef, useEffect, useCallback } from "react";
import {
  type GalleryPhoto,
  type UploadProgress,
  fetchPhotos,
  uploadPhoto,
  updatePhoto,
  deletePhoto,
  validateFile,
} from "@/lib/galleryAPI";
import { useAccount } from "@/lib/useAccount";

const CATEGORIES = [
  { id: "all", label: "All", emoji: "🎂" },
  { id: "regular", label: "Regular Cake", emoji: "🍰" },
  { id: "wedding", label: "Wedding / Engagement", emoji: "💍" },
  { id: "gaye-holud", label: "Gaye Holud / Mehedi", emoji: "🌼" },
  { id: "birthday", label: "Birthday", emoji: "🎉" },
  { id: "anniversary", label: "Anniversary", emoji: "🥂" },
  { id: "valentines", label: "Valentine's Day", emoji: "❤️" },
  { id: "mothers-fathers", label: "Mother's / Father's Day", emoji: "🌷" },
  { id: "choco-drip", label: "Chocolate Drip Cake", emoji: "🍫" },
  { id: "picture", label: "Picture Added Cake", emoji: "🖼️" },
];

const inputStyle = {
  borderColor: "#FFD3E4",
  background: "#FFF1E1",
  color: "#4A2E3B",
  fontFamily: "'Quicksand', sans-serif",
};
const inputClass = "w-full px-4 py-3 rounded-2xl border-2 outline-none text-sm font-medium transition-all focus:border-[#D6336C]";

export default function Gallery() {
  const { account } = useAccount();
  const isOwner = account?.role === "OWNER";
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<GalleryPhoto | null>(null);
  const [editTiers, setEditTiers] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pending upload state
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingName, setPendingName] = useState("");
  const [pendingTiers, setPendingTiers] = useState("");
  const [pendingWeight, setPendingWeight] = useState("");
  const [pendingPrice, setPendingPrice] = useState("");
  const [pendingFlavour, setPendingFlavour] = useState("");
  const [pendingCategory, setPendingCategory] = useState("regular");
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchPhotos()
      .then(setPhotos)
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false));
  }, []);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const errors: string[] = [];
    const valid: File[] = [];
    for (const f of incoming) {
      const err = validateFile(f);
      if (err) errors.push(err);
      else valid.push(f);
    }
    setValidationErrors(errors);
    if (valid.length > 0) setPendingFiles((prev) => [...prev, ...valid]);
  };

  const removePending = (i: number) =>
    setPendingFiles((prev) => prev.filter((_, j) => j !== i));

  const handleUpload = useCallback(async () => {
    if (pendingFiles.length === 0 || uploading) return;
    setUploading(true);

    const initialProgress: UploadProgress[] = pendingFiles.map((f) => ({
      fileName: f.name,
      progress: 0,
      status: "uploading",
    }));
    setUploadProgress(initialProgress);

    const uploaded: GalleryPhoto[] = [];

    for (let i = 0; i < pendingFiles.length; i++) {
      const file = pendingFiles[i];
      try {
        const photo = await uploadPhoto(
          file,
          {
            name: pendingName || file.name.replace(/\.[^.]+$/, ""),
            category: pendingCategory,
            flavour: pendingFlavour,
            cake_size: pendingTiers && pendingWeight ? `${pendingTiers} / ${pendingWeight}` : pendingTiers || pendingWeight,
            price: pendingPrice,
          },
          (pct) =>
            setUploadProgress((prev) =>
              prev.map((p, j) => (j === i ? { ...p, progress: pct } : p))
            ),
        );
        uploaded.push(photo);
        setUploadProgress((prev) =>
          prev.map((p, j) => (j === i ? { ...p, progress: 100, status: "done" } : p))
        );
      } catch (err: any) {
        setUploadProgress((prev) =>
          prev.map((p, j) =>
            j === i ? { ...p, status: "error", error: err.message ?? "Upload failed" } : p
          )
        );
      }
    }

    if (uploaded.length > 0) {
      setPhotos((prev) => [...uploaded, ...prev]);
    }

    setPendingFiles([]);
    setPendingName("");
    setPendingTiers("");
    setPendingWeight("");
    setPendingPrice("");
    setPendingFlavour("");
    setPendingCategory("regular");
    setUploading(false);
  }, [pendingFiles, pendingName, pendingCategory, pendingFlavour, pendingTiers, pendingWeight, pendingPrice, uploading]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setSaveError(null);
    try {
      const photo = photos.find((p) => p.id === deleteTarget);
      await deletePhoto(deleteTarget, photo?.path ?? "");
      setPhotos((prev) => prev.filter((p) => p.id !== deleteTarget));
      if (selected === deleteTarget) setSelected(null);
      setDeleteTarget(null);
    } catch (error) {
      setSaveError(error instanceof Error ? `Photo was not deleted: ${error.message}` : "Photo was not deleted.");
    }
    setDeleting(false);
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    setSaveError(null);

    const tiers = editTiers.trim();
    const weight = editWeight.trim();
    const cake_size = tiers && weight ? `${tiers} / ${weight}` : tiers || weight;

    const patch = {
      ...editTarget,
      name: editTarget.name,
      cake_size,
      price: editTarget.price,
      flavour: editTarget.flavour,
      category: editTarget.category,
    };

    try {
      const updated = await updatePhoto(editTarget.id, patch);
      setPhotos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err: any) {
      setSaveError(`Photo was not saved: ${err.message ?? "unknown error"}`);
      setSaving(false);
      return;
    }

    setEditTarget(null);
    setSaving(false);
  };

  const filteredPhotos = activeCategory === "all"
    ? photos
    : photos.filter((p) => p.category === activeCategory);

  return (
    <div>
      {/* Header */}
      <section
        className="py-14 px-6 text-center"
        style={{ background: "linear-gradient(160deg, rgba(255,211,228,0.7) 0%, rgba(255,241,225,0.4) 80%)" }}
      >
        <h1 className="text-5xl md:text-7xl font-bold mb-2" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
          The Gallery
        </h1>
        <p className="text-lg" style={{ color: "#7A5568" }}>
          Browse our cakes and tap one to use as design inspiration 🐾
        </p>
        {selected !== null && (
          <div className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full font-semibold text-sm" style={{ background: "#D6336C", color: "#fff" }}>
            🐾 Inspiration selected! Mention this in your order notes.
          </div>
        )}
      </section>

      <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-8">

        {/* Category filter */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className="px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
              style={{
                borderColor: activeCategory === cat.id ? "#D6336C" : "#FFD3E4",
                background: activeCategory === cat.id ? "#D6336C" : "rgba(255,255,255,0.7)",
                color: activeCategory === cat.id ? "#fff" : "#4A2E3B",
              }}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>

        {/* Gallery grid */}
        {loading ? (
          <div className="flex flex-col items-center gap-4 py-20">
            <div className="w-12 h-12 rounded-full border-4 border-[#FFD3E4] border-t-[#D6336C] animate-spin" />
            <p className="text-sm font-medium" style={{ color: "#7A5568" }}>Loading gallery…</p>
          </div>
        ) : filteredPhotos.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {filteredPhotos.map((photo) => {
              const isSelected = selected === photo.id;
              const catLabel = CATEGORIES.find((c) => c.id === photo.category);
              return (
                <div key={photo.id} className="relative group flex flex-col">
                  <button
                    onClick={() => setSelected(isSelected ? null : photo.id)}
                    className="w-full rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] relative"
                    style={{ border: isSelected ? "3px solid #D6336C" : "3px solid transparent", background: "#FFD3E4" }}
                  >
                    <img
                      src={photo.url}
                      alt={photo.name}
                      className="w-full object-cover"
                      style={{ height: "200px", display: "block" }}
                    />
                    <div
                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ background: "rgba(214,51,108,0.22)" }}
                    >
                      <span className="text-4xl">{isSelected ? "🐾" : "🎂"}</span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-3 left-3 w-9 h-9 rounded-full flex items-center justify-center text-base shadow-md" style={{ background: "#D6336C" }}>
                        🐾
                      </div>
                    )}
                    {catLabel && (
                      <div className="absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(255,255,255,0.9)", color: "#D6336C" }}>
                        {catLabel.emoji}
                      </div>
                    )}
                  </button>

                  <div className="flex gap-2 mt-2 px-1 flex-wrap">
                    {catLabel && catLabel.id !== "all" && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#FFD3E4", color: "#D6336C" }}>
                        {catLabel.emoji} {catLabel.label}
                      </span>
                    )}
                    {photo.cake_size && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#FFD3E4", color: "#D6336C" }}>
                        📏 {photo.cake_size}
                      </span>
                    )}
                    {photo.price && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#F2B705", color: "#4A2E3B" }}>
                        ৳{photo.price}
                      </span>
                    )}
                    {photo.flavour && (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#FFF1E1", color: "#7A5568", border: "1.5px solid #FFD3E4" }}>
                        🍰 {photo.flavour}
                      </span>
                    )}
                  </div>
                  {photo.name && (
                    <p className="text-xs mt-1 px-1 font-medium truncate" style={{ color: "#7A5568" }}>{photo.name}</p>
                  )}

                  {isOwner && <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => {
                        const parts = photo.cake_size?.split("/").map(s => s.trim()) ?? [];
                        setEditTiers(parts[0] ?? "");
                        setEditWeight(parts[1] ?? "");
                        setEditTarget({ ...photo });
                        setSaveError(null);
                      }}
                      className="flex-1 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all hover:bg-[#FFD3E4]"
                      style={{ borderColor: "#FFD3E4", color: "#7A5568" }}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(photo.id)}
                      className="flex-1 py-1.5 rounded-xl text-xs font-semibold transition-all hover:opacity-80"
                      style={{ background: "#D6336C", color: "#fff" }}
                    >
                      🗑 Delete
                    </button>
                  </div>}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <div className="w-24 h-24 rounded-full flex items-center justify-center text-5xl shadow-md" style={{ background: "#FFD3E4" }}>
              {activeCategory === "all" ? "🐱" : (CATEGORIES.find(c => c.id === activeCategory)?.emoji ?? "🎂")}
            </div>
            <h3 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
              {activeCategory === "all" ? "No photos yet" : `No ${CATEGORIES.find(c => c.id === activeCategory)?.label} photos yet`}
            </h3>
            <p className="text-sm max-w-xs" style={{ color: "#7A5568" }}>
              {activeCategory === "all" ? "Upload the first cake photo below! 🎂" : "No photos in this category yet. Upload one below!"}
            </p>
          </div>
        )}

        {/* Upload panel */}
        {isOwner && <div className="w-full flex flex-col gap-5">
          <h3 className="text-xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
            🐾 Upload Photos
          </h3>

          <div
            className="rounded-3xl p-8 flex flex-col items-center gap-4 text-center cursor-pointer transition-all"
            style={{
              background: dragOver ? "#FFD3E4" : "rgba(255,255,255,0.8)",
              border: `2.5px dashed ${dragOver ? "#D6336C" : "#FFD3E4"}`,
            }}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
          >
            <span className="text-4xl">📸</span>
            <p className="font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>
              Drag & drop or click to add photos
            </p>
            <p className="text-xs" style={{ color: "#7A5568" }}>JPG, PNG, WEBP · Up to 20 MB per file · Multiple files supported</p>
            <button
              className="px-5 py-2.5 rounded-2xl text-sm font-bold shadow-sm hover:scale-105 transition-all"
              style={{ background: "#D6336C", color: "#fff" }}
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
            >
              Choose Photos
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </div>

          {/* Validation errors */}
          {validationErrors.length > 0 && (
            <div className="rounded-2xl p-4 flex flex-col gap-2" style={{ background: "#FFD3E4", border: "2px solid #D6336C" }}>
              {validationErrors.map((err, i) => (
                <p key={i} className="text-sm font-semibold" style={{ color: "#D6336C" }}>⚠️ {err}</p>
              ))}
            </div>
          )}

          {/* Upload progress */}
          {uploadProgress.length > 0 && (
            <div className="rounded-3xl p-5 flex flex-col gap-3" style={{ background: "rgba(255,255,255,0.9)", border: "2px solid #FFD3E4" }}>
              <h4 className="font-bold text-sm" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>Upload Progress</h4>
              {uploadProgress.map((p, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-medium" style={{ color: "#7A5568" }}>
                    <span className="truncate max-w-[70%]">{p.fileName}</span>
                    <span style={{ color: p.status === "error" ? "#D6336C" : p.status === "done" ? "#2e9e6b" : "#7A5568" }}>
                      {p.status === "done" ? "✓ Done" : p.status === "error" ? `✕ ${p.error}` : `${p.progress}%`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#FFD3E4" }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${p.progress}%`,
                        background: p.status === "error" ? "#D6336C" : p.status === "done" ? "#2e9e6b" : "#D6336C",
                      }}
                    />
                  </div>
                </div>
              ))}
              {!uploading && (
                <button
                  onClick={() => setUploadProgress([])}
                  className="text-xs font-semibold self-end px-3 py-1 rounded-xl"
                  style={{ background: "#FFD3E4", color: "#D6336C" }}
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {/* Pending files */}
          {pendingFiles.length > 0 && (
            <div className="rounded-3xl p-6 flex flex-col gap-5" style={{ background: "rgba(255,255,255,0.9)", border: "2px solid #FFD3E4" }}>
              <h4 className="font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>
                {pendingFiles.length} photo{pendingFiles.length > 1 ? "s" : ""} ready to upload
              </h4>

              {/* Previews */}
              <div className="flex gap-3 flex-wrap">
                {pendingFiles.map((f, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={URL.createObjectURL(f)}
                      alt={f.name}
                      className="w-20 h-20 object-cover rounded-2xl"
                      style={{ border: "2px solid #FFD3E4" }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 px-1 py-0.5 text-center" style={{ background: "rgba(74,46,59,0.6)", borderRadius: "0 0 1rem 1rem" }}>
                      <p className="text-white text-[10px] truncate">{(f.size / 1024 / 1024).toFixed(1)} MB</p>
                    </div>
                    <button
                      onClick={() => removePending(i)}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shadow"
                      style={{ background: "#D6336C", color: "#fff" }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Metadata */}
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Category</label>
                <select className={inputClass} style={{ ...inputStyle, appearance: "none" as const }} value={pendingCategory} onChange={(e) => setPendingCategory(e.target.value)}>
                  {CATEGORIES.filter(c => c.id !== "all").map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.emoji} {cat.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Name / Label</label>
                  <input type="text" className={inputClass} style={inputStyle} placeholder="e.g. Rose Garden Cake" value={pendingName} onChange={(e) => setPendingName(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Price (৳)</label>
                  <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "2000"' value={pendingPrice} onChange={(e) => setPendingPrice(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Tiers</label>
                  <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "2 tier"' value={pendingTiers} onChange={(e) => setPendingTiers(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Weight / Size</label>
                  <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "1.5 lbs"' value={pendingWeight} onChange={(e) => setPendingWeight(e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Flavour</label>
                  <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "Strawberry"' value={pendingFlavour} onChange={(e) => setPendingFlavour(e.target.value)} />
                </div>
              </div>

              <p className="text-xs" style={{ color: "#7A5568" }}>
                Metadata applies to all photos in this batch. Edit individually after uploading.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex-1 py-3 rounded-2xl font-bold text-sm shadow-md transition-all hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}
                >
                  {uploading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {uploading ? "Uploading…" : "Upload to Gallery"}
                </button>
                <button
                  onClick={() => { setPendingFiles([]); setValidationErrors([]); }}
                  disabled={uploading}
                  className="px-5 py-3 rounded-2xl text-sm font-semibold border-2 disabled:opacity-50"
                  style={{ borderColor: "#FFD3E4", color: "#7A5568" }}
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>}
      </div>

      {/* Delete modal */}
      {isOwner && deleteTarget !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6" style={{ background: "rgba(74,46,59,0.5)", backdropFilter: "blur(4px)" }}>
          <div className="w-full max-w-sm rounded-3xl p-8 flex flex-col items-center gap-5 shadow-xl" style={{ background: "#fff", border: "3px solid #FFD3E4" }}>
            <span className="text-5xl">🐾</span>
            <h3 className="text-2xl font-bold text-center" style={{ fontFamily: "'Fredoka', sans-serif", color: "#4A2E3B" }}>Delete this photo?</h3>
            <p className="text-sm text-center" style={{ color: "#7A5568" }}>This removes it from the gallery and storage permanently.</p>
            {saveError && <p role="alert" className="text-xs text-center" style={{ color: "#B42318" }}>{saveError}</p>}
            <div className="flex gap-3 w-full">
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="flex-1 py-3 rounded-2xl font-bold border-2 transition-all hover:bg-[#FFF1E1] disabled:opacity-50" style={{ borderColor: "#FFD3E4", color: "#4A2E3B" }}>Keep it</button>
              <button onClick={confirmDelete} disabled={deleting} className="flex-1 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#D6336C", color: "#fff" }}>
                {deleting && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {isOwner && editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto" style={{ background: "rgba(74,46,59,0.5)", backdropFilter: "blur(4px)" }}>
          <div className="w-full max-w-sm rounded-3xl p-7 flex flex-col gap-4 shadow-xl" style={{ background: "#fff", border: "3px solid #FFD3E4" }}>
            <h3 className="text-2xl font-bold" style={{ fontFamily: "'Fredoka', sans-serif", color: "#D6336C" }}>✏️ Edit Photo Info</h3>
            <img src={editTarget.url} alt={editTarget.name} className="w-full h-32 object-cover rounded-2xl" style={{ border: "2px solid #FFD3E4" }} />

            {/* Category */}
            <div>
              <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Category</label>
              <select className={inputClass} style={{ ...inputStyle, appearance: "none" as const }} value={editTarget.category} onChange={(e) => setEditTarget({ ...editTarget, category: e.target.value })}>
                {CATEGORIES.filter(c => c.id !== "all").map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.emoji} {cat.label}</option>
                ))}
              </select>
            </div>

            {/* Name */}
            <div>
              <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Name / Label</label>
              <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "Rose Garden Cake"' value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} />
            </div>

            {/* Tiers + Weight side by side */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Tiers</label>
                <input
                  type="text"
                  className={inputClass}
                  style={inputStyle}
                  placeholder='e.g. "2 tier"'
                  value={editTiers}
                  onChange={(e) => setEditTiers(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Weight / Size</label>
                <input
                  type="text"
                  className={inputClass}
                  style={inputStyle}
                  placeholder='e.g. "1.5 lbs"'
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value)}
                />
              </div>
            </div>

            {/* Price */}
            <div>
              <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Price (৳)</label>
              <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "2000"' value={editTarget.price} onChange={(e) => setEditTarget({ ...editTarget, price: e.target.value })} />
            </div>

            {/* Flavour */}
            <div>
              <label className="text-xs font-semibold mb-1 block" style={{ color: "#7A5568" }}>Flavour</label>
              <input type="text" className={inputClass} style={inputStyle} placeholder='e.g. "Strawberry with filling"' value={editTarget.flavour} onChange={(e) => setEditTarget({ ...editTarget, flavour: e.target.value })} />
            </div>

            {/* Save error */}
            {saveError && (
              <p className="text-xs font-semibold rounded-xl px-3 py-2" style={{ background: "#FFD3E4", color: "#D6336C" }}>
                ⚠️ {saveError}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={saveEdit} disabled={saving} className="flex-1 py-3 rounded-2xl font-bold shadow-md flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: "#D6336C", color: "#fff", fontFamily: "'Fredoka', sans-serif" }}>
                {saving && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {saving ? "Saving…" : "Save"}
              </button>
              <button onClick={() => { setEditTarget(null); setSaveError(null); }} disabled={saving} className="px-5 py-3 rounded-2xl font-semibold border-2 disabled:opacity-50" style={{ borderColor: "#FFD3E4", color: "#7A5568" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
