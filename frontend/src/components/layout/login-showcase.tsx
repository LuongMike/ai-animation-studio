import { Film, Play, Sparkles } from 'lucide-react';

export function LoginShowcase() {
  return (
    <div className="relative hidden h-full w-1/2 flex-col justify-between overflow-hidden bg-[#0c1b33] p-10 text-white lg:flex">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-400/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl animate-float-slower" />

      {/* Animated storyboard frames */}
      <div className="relative flex-1 flex items-center justify-center">
        <div className="relative h-72 w-full max-w-md">
          <div className="absolute left-2 top-6 h-52 w-40 -rotate-12 rounded-2xl border border-sky-300/30 bg-sky-400/10 p-2 shadow-xl backdrop-blur-sm animate-card-drift-a">
            <div className="h-full rounded-xl bg-gradient-to-br from-sky-400/40 to-teal-300/20" />
          </div>
          <div className="absolute right-2 top-4 h-52 w-40 rotate-12 rounded-2xl border border-teal-300/30 bg-teal-400/10 p-2 shadow-xl backdrop-blur-sm animate-card-drift-b">
            <div className="h-full rounded-xl bg-gradient-to-br from-teal-300/40 to-sky-500/20" />
          </div>
          <div className="absolute left-1/2 top-0 h-64 w-44 -translate-x-1/2 rounded-2xl border border-white/30 bg-white/10 p-2.5 shadow-2xl backdrop-blur-md animate-card-center">
            <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-sky-500 via-sky-400 to-teal-300">
              <div className="absolute inset-0 opacity-30 animate-shimmer bg-gradient-to-r from-transparent via-white to-transparent" />
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm">
                <Film className="h-8 w-8 text-white" aria-hidden="true" />
              </span>
              <span className="mt-4 rounded-full bg-white/25 px-3 py-1 text-xs font-semibold tracking-wide">
                AI ANIMATION
              </span>
            </div>
          </div>
          <span className="absolute bottom-2 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-teal-300 text-slate-900 shadow-lg animate-pulse-soft">
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="relative space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/40 bg-teal-300/10 px-3 py-1 text-xs font-medium text-teal-200">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          AI Animation Studio
        </div>
        <h2 className="text-3xl font-bold leading-tight tracking-tight">
          Biến ý tưởng thành chuyển động
        </h2>
        <p className="max-w-md text-sm text-sky-100/80">
          Không gian sáng tạo với tông xanh dương da trời và xanh ngọc sáng, tối ưu cho dựng hình và biên tập hoạt hình.
        </p>
      </div>
    </div>
  );
}
