import { Shield, BarChart3, Link2, FileText, Users, Lock } from "lucide-react";

export function Banner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-neutral-100 p-4">
      <div
        style={{ width: 1080, height: 1080 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] text-white shadow-2xl"
      >
        <div className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
            backgroundSize: '32px 32px'
          }}
        />

        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-blue-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-indigo-500/10 blur-[100px]" />

        <div className="relative z-10 flex flex-col h-full p-16">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">FoolShare</h1>
              <p className="text-sm text-blue-300/80 font-medium tracking-widest uppercase">foolshare.xyz</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center -mt-8">
            <h2 className="text-[3.2rem] leading-[1.1] font-extrabold tracking-tight mb-6">
              Condividi documenti.
              <br />
              <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
                Proteggi il business.
              </span>
            </h2>
            <p className="text-xl text-slate-300/90 max-w-[580px] leading-relaxed mb-12">
              La piattaforma professionale per condividere documenti sensibili con controllo degli accessi, analytics e firma digitale NDA.
            </p>

            <div className="grid grid-cols-3 gap-5">
              <FeatureCard
                icon={<Link2 className="w-5 h-5" />}
                title="Link condivisibili"
                desc="Condividi con un link sicuro e tracciabile"
              />
              <FeatureCard
                icon={<BarChart3 className="w-5 h-5" />}
                title="Analytics avanzati"
                desc="Monitora visite, download e interazioni"
              />
              <FeatureCard
                icon={<Lock className="w-5 h-5" />}
                title="NDA digitale"
                desc="Firma MNDA prima dell'accesso ai documenti"
              />
              <FeatureCard
                icon={<FileText className="w-5 h-5" />}
                title="Data Room"
                desc="Due diligence sicura per operazioni M&A"
              />
              <FeatureCard
                icon={<Users className="w-5 h-5" />}
                title="Funding Room"
                desc="Raccogli capitali e traccia impegni investitori"
              />
              <FeatureCard
                icon={<Shield className="w-5 h-5" />}
                title="White-label"
                desc="Il tuo brand, la tua professionalità"
              />
            </div>
          </div>

          <div className="flex items-center justify-between mt-auto pt-8 border-t border-white/10">
            <div className="flex items-center gap-6">
              <PriceBadge label="Free" price="€0" sub="/mese" />
              <div className="w-px h-10 bg-white/15" />
              <PriceBadge label="Premium" price="€49" sub="/mese" highlight />
            </div>
            <div className="flex items-center gap-3">
              <div className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold text-lg shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-shadow">
                Inizia gratis
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="group p-5 rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] hover:border-white/[0.15] transition-all duration-300">
      <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-400 mb-3 group-hover:bg-blue-500/25 transition-colors">
        {icon}
      </div>
      <h3 className="text-base font-semibold mb-1">{title}</h3>
      <p className="text-sm text-slate-400 leading-snug">{desc}</p>
    </div>
  );
}

function PriceBadge({ label, price, sub, highlight }: { label: string; price: string; sub: string; highlight?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className={`text-xs font-semibold uppercase tracking-wider ${highlight ? 'text-blue-400' : 'text-slate-400'}`}>
        {label}
      </span>
      <span className={`text-2xl font-bold ${highlight ? 'text-white' : 'text-slate-300'}`}>{price}</span>
      <span className="text-sm text-slate-500">{sub}</span>
    </div>
  );
}
