const LINE_WIDTHS = Array.from(
  { length: 15 },
  () => `${Math.floor(Math.random() * 60) + 20}%`,
);

export function EditorPanelSkeleton() {
  return (
    <div className="relative">
      <div className="absolute inset-0 bg-linear-to-br from-blue-500/5 via-transparent to-purple-500/5 rounded-xl blur-2xl" />

      <div className="relative bg-[#12121a]/90 backdrop-blur rounded-xl border border-white/5 p-6 h-150">
        <div className="relative rounded-xl overflow-hidden ring-1 ring-white/5">
          <div className="absolute inset-0 bg-linear-to-br from-blue-500/5 via-transparent to-purple-500/5" />

          <div className="h-150 bg-[#1e1e2e]/50 backdrop-blur-sm p-4">
            {LINE_WIDTHS.map((width, i) => (
              <div key={i} className="flex items-center gap-4 mb-3">
                <div className="w-12 h-4 bg-white/5 rounded" />
                <div className="h-4 bg-white/5 rounded" style={{ width }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
