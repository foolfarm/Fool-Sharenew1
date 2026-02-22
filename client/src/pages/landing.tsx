import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import {
  FileText,
  Upload,
  Check,
  ArrowRight,
  Lock,
  BarChart3,
  LayoutDashboard,
  FolderOpen,
  PenTool,
  Shield,
  Globe,
  Clock,
  ArrowDown,
  Rocket,
  Send,
  Bot,
  Eye,
  Users,
  Zap,
  Menu,
  X,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

import heroDashboardImg from "../assets/images/hero-dashboard.png";
import featureSecurityImg from "../assets/images/feature-security.png";
import featureAnalyticsImg from "../assets/images/feature-analytics.png";
import featureDataroomImg from "../assets/images/feature-dataroom.png";
import featureNdaImg from "../assets/images/feature-nda.png";
import featureFundraisingImg from "../assets/images/feature-fundraising.png";
import featureAiAgentImg from "../assets/images/feature-ai-agent.png";

function useScrollReveal({
  threshold = 0.15,
  delay = 0,
  direction = "up" as "up" | "left" | "right",
} = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const translateMap = {
    up: isMobile ? "translateY(20px)" : "translateY(40px)",
    left: isMobile ? "translateY(20px)" : "translateX(-40px)",
    right: isMobile ? "translateY(20px)" : "translateX(40px)",
  };

  const style: React.CSSProperties = {
    opacity: isVisible ? 1 : 0,
    transform: isVisible ? "translate(0,0)" : translateMap[direction],
    transition: `opacity 0.7s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.7s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
  };

  return { ref, style, isVisible };
}

function ScrollReveal({
  children,
  delay = 0,
  direction = "up" as "up" | "left" | "right",
  threshold = 0.15,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "left" | "right";
  threshold?: number;
  className?: string;
}) {
  const { ref, style } = useScrollReveal({ delay, direction, threshold });
  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  );
}

function useParallax(speed = 0.05) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const isMobileRef = useRef(false);

  useEffect(() => {
    const checkMobile = () => {
      isMobileRef.current = window.innerWidth < 768;
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);

    let ticking = false;
    const handleScroll = () => {
      if (isMobileRef.current) return;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          if (ref.current) {
            const rect = ref.current.getBoundingClientRect();
            const center = rect.top + rect.height / 2;
            const viewCenter = window.innerHeight / 2;
            setOffset((center - viewCenter) * speed);
          }
          ticking = false;
        });
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", checkMobile);
    };
  }, [speed]);

  const style: React.CSSProperties = {
    transform: `translateY(${offset}px)`,
    willChange: "transform",
  };

  return { ref, style };
}

function ParallaxImage({ children, speed = 0.03 }: { children: React.ReactNode; speed?: number }) {
  const { ref, style } = useParallax(speed);
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  );
}

interface PublicProject {
  id: string;
  name: string;
  oneLiner: string | null;
  sector: string | null;
  stage: string | null;
  shareId: string;
  targetRaise: number | null;
  totalCommitted: number;
  totalCommitments: number;
  instrument: string | null;
  valuation: number | null;
  valuationType: string | null;
  currency: string;
  createdAt: Date;
  status: string;
  commitmentDeadline: string | null;
}

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function AnimatedWord() {
  const words = ["documenti", "pitch deck", "data room", "fundraising", "contratti"];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % words.length);
        setIsAnimating(false);
      }, 400);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className="inline-block relative overflow-hidden" style={{ minWidth: "200px" }}>
      <span
        className="inline-block transition-all duration-400"
        style={{
          transform: isAnimating ? "translateY(-100%)" : "translateY(0)",
          opacity: isAnimating ? 0 : 1,
          color: "hsl(var(--primary))",
        }}
      >
        {words[currentIndex]}
      </span>
    </span>
  );
}

function AnimatedCounter({ target, suffix = "", duration = 2000 }: { target: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const startTime = Date.now();
          const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * target));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration, hasAnimated]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

function HeroSection({ user, scrollToSection }: { user: any; scrollToSection: (id: string) => void }) {
  const [heroVisible, setHeroVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setHeroVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <section className="relative pt-32 pb-8 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute w-[600px] h-[600px] rounded-full"
            style={{
              top: "-200px",
              right: "-100px",
              background: "radial-gradient(circle, hsl(var(--primary) / 0.08), transparent 70%)",
              animation: "heroOrb 20s ease-in-out infinite",
            }}
          />
          <div
            className="absolute w-[500px] h-[500px] rounded-full"
            style={{
              bottom: "-100px",
              left: "-150px",
              background: "radial-gradient(circle, hsl(var(--primary) / 0.05), transparent 70%)",
              animation: "heroOrb 25s ease-in-out 5s infinite reverse",
            }}
          />
          <div
            className="absolute w-[300px] h-[300px] rounded-full"
            style={{
              top: "40%",
              left: "50%",
              background: "radial-gradient(circle, hsl(var(--primary) / 0.03), transparent 70%)",
              animation: "heroOrb 15s ease-in-out 2s infinite",
            }}
          />
        </div>

        <div
          className="relative max-w-4xl mx-auto text-center"
          style={{
            opacity: heroVisible ? 1 : 0,
            transform: heroVisible ? "translateY(0)" : "translateY(30px)",
            transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <div
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full border bg-muted/50 text-xs font-medium mb-10"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0)" : "translateY(20px)",
              transition: "all 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.2s",
            }}
          >
            <Zap className="w-3.5 h-3.5" style={{ color: "hsl(var(--primary))" }} />
            Provalo gratis per 7 giorni, nessuna carta richiesta
          </div>

          <h1
            className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] mb-8"
            style={{
              letterSpacing: "-0.04em",
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0)" : "translateY(20px)",
              transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s",
            }}
          >
            Condividi i tuoi
            <br />
            <AnimatedWord />
            <br />
            in modo sicuro
          </h1>

          <p
            className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0)" : "translateY(20px)",
              transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.5s",
            }}
          >
            La piattaforma italiana per data room sicure, NDA digitali e fundraising.
            Proteggi i tuoi documenti, traccia ogni visualizzazione e gestisci il tuo round di investimento.
          </p>

          <div
            className="flex items-center justify-center gap-4 flex-wrap mb-12"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0)" : "translateY(20px)",
              transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.6s",
            }}
          >
            <Link href={user ? "/dashboard" : "/auth"}>
              <Button size="lg" className="h-14 px-10 text-base font-semibold rounded-full shadow-lg" data-testid="button-cta-hero">
                Inizia gratis
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              className="h-14 px-10 text-base rounded-full"
              onClick={() => scrollToSection("funzionalita")}
              data-testid="button-scopri"
            >
              Scopri come funziona
            </Button>
          </div>

          <div
            className="flex items-center justify-center gap-8 flex-wrap text-sm text-muted-foreground"
            style={{
              opacity: heroVisible ? 1 : 0,
              transition: "opacity 0.8s ease 0.8s",
            }}
          >
            <span className="flex items-center gap-1.5" data-testid="text-trust-1">
              <Shield className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
              Crittografia 256-bit
            </span>
            <span className="flex items-center gap-1.5" data-testid="text-trust-2">
              <Globe className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
              GDPR compliant
            </span>
            <span className="flex items-center gap-1.5" data-testid="text-trust-3">
              <Zap className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
              Setup in 30 secondi
            </span>
          </div>
        </div>
      </section>

      <section className="relative px-6 pb-20 pt-8">
        <div className="max-w-5xl mx-auto">
          <div
            className="relative"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0) scale(1)" : "translateY(40px) scale(0.95)",
              transition: "all 1s cubic-bezier(0.16, 1, 0.3, 1) 0.7s",
            }}
          >
            <div className="rounded-md border bg-card p-2 sm:p-3 shadow-2xl" style={{ boxShadow: "0 25px 80px -12px hsl(var(--primary) / 0.15), 0 0 0 1px hsl(var(--border))" }}>
              <img
                src={heroDashboardImg}
                alt="FoolShare Dashboard - Condivisione documenti professionale"
                className="w-full rounded-md"
                data-testid="img-hero-dashboard"
              />
            </div>

            <div
              className="absolute -top-5 -left-5 px-4 py-3 rounded-md border bg-card shadow-lg hidden lg:flex items-center gap-3"
              style={{ animation: "heroFloat 6s ease-in-out infinite" }}
            >
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "hsl(var(--primary) / 0.1)" }}>
                <Lock className="w-4 h-4" style={{ color: "hsl(var(--primary))" }} />
              </div>
              <div>
                <p className="text-xs font-semibold">NDA Firmato</p>
                <p className="text-[10px] text-muted-foreground">Accesso autorizzato</p>
              </div>
              <div className="w-2 h-2 rounded-full ml-1" style={{ background: "hsl(142 76% 36%)" }} />
            </div>

            <div
              className="absolute -bottom-4 -right-4 px-4 py-3 rounded-md border bg-card shadow-lg hidden lg:flex items-center gap-3"
              style={{ animation: "heroFloat 6s ease-in-out 2s infinite" }}
            >
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "hsl(142 76% 36% / 0.1)" }}>
                <BarChart3 className="w-4 h-4" style={{ color: "hsl(142 76% 36%)" }} />
              </div>
              <div>
                <p className="text-xs font-semibold">324 visualizzazioni</p>
                <p className="text-[10px] text-muted-foreground">+47% questa settimana</p>
              </div>
            </div>

            <div
              className="absolute top-1/2 -right-6 -translate-y-1/2 px-4 py-3 rounded-md border bg-card shadow-lg hidden xl:flex items-center gap-3"
              style={{ animation: "heroFloat 6s ease-in-out 4s infinite" }}
            >
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "hsl(38 92% 50% / 0.1)" }}>
                <Eye className="w-4 h-4" style={{ color: "hsl(38 92% 50%)" }} />
              </div>
              <div>
                <p className="text-xs font-semibold">Nuovo viewer</p>
                <p className="text-[10px] text-muted-foreground">Milano, Italia</p>
              </div>
            </div>

            <div
              className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-[80%] h-24 rounded-full pointer-events-none"
              style={{
                background: "radial-gradient(ellipse, hsl(var(--primary) / 0.12), transparent 70%)",
                filter: "blur(30px)",
              }}
            />
          </div>
        </div>
      </section>

      <section className="py-12 px-6 border-y bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                <AnimatedCounter target={2500} suffix="+" />
              </p>
              <p className="text-sm text-muted-foreground mt-1">Documenti condivisi</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                <AnimatedCounter target={850} suffix="+" />
              </p>
              <p className="text-sm text-muted-foreground mt-1">NDA firmati</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                <AnimatedCounter target={99} suffix="%" />
              </p>
              <p className="text-sm text-muted-foreground mt-1">Uptime garantito</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                <AnimatedCounter target={50} suffix="+" />
              </p>
              <p className="text-sm text-muted-foreground mt-1">Startup attive</p>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes heroFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes heroOrb {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -20px) scale(1.05); }
          66% { transform: translate(-20px, 15px) scale(0.95); }
        }
      `}</style>
    </>
  );
}

export default function LandingPage() {
  usePageMeta(
    "FoolShare - Data Room Sicura e Fundraising OS per Professionisti",
    "Condividi documenti in modo sicuro con NDA digitali, analytics avanzati e accesso controllato. Crea Project Room per gestire il tuo round di investimento con data room dedicata e soft commitment tracking."
  );
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "complete">("idle");
  const [progress, setProgress] = useState(0);
  const [contactForm, setContactForm] = useState({ fullName: "", company: "", email: "", phone: "", message: "" });
  const [contactPrivacy, setContactPrivacy] = useState(false);
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();

  const { data: publicProjects = [] } = useQuery<PublicProject[]>({
    queryKey: ["/api/project-rooms/public"],
  });
  const featuredRealProjects = publicProjects.slice(0, 6);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const droppedFile = e.dataTransfer.files?.[0];
      const acceptedTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
      ];
      const acceptedExts = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];
      const ext = droppedFile?.name?.toLowerCase().match(/\.[^.]+$/)?.[0];
      if (droppedFile && (acceptedTypes.includes(droppedFile.type) || (ext && acceptedExts.includes(ext)))) {
        handleUpload(droppedFile);
      } else {
        toast({
          title: "Formato non valido",
          description: "Formati supportati: PDF, PowerPoint, Excel, Word",
          variant: "destructive",
        });
      }
    },
    [toast]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile) {
        const acceptedTypes = [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/msword",
        ];
        const acceptedExts = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];
        const ext = selectedFile.name.toLowerCase().match(/\.[^.]+$/)?.[0];
        if (acceptedTypes.includes(selectedFile.type) || (ext && acceptedExts.includes(ext))) {
          handleUpload(selectedFile);
        } else {
          toast({
            title: "Formato non valido",
            description: "Formati supportati: PDF, PowerPoint, Excel, Word",
            variant: "destructive",
          });
        }
      }
    },
    [toast]
  );

  const handleUpload = async (uploadFile: File) => {
    setFile(uploadFile);
    setUploadState("uploading");
    setProgress(10);

    try {
      const urlResponse = await fetch("/api/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uploadFile.name,
          size: uploadFile.size,
          contentType: uploadFile.type,
        }),
      });

      if (!urlResponse.ok) {
        navigate("/auth");
        return;
      }

      const { uploadURL, objectPath } = await urlResponse.json();
      setProgress(30);

      await fetch(uploadURL, {
        method: "PUT",
        body: uploadFile,
        headers: { "Content-Type": uploadFile.type },
      });

      setProgress(70);

      const title = uploadFile.name.replace(/\.(pdf|pptx?|xlsx?|docx?)$/i, "");
      const saveResponse = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title,
          originalFilename: uploadFile.name,
          objectPath,
          fileSize: uploadFile.size,
          mimeType: uploadFile.type,
        }),
      });

      if (!saveResponse.ok) {
        throw new Error("Impossibile salvare");
      }

      const doc = await saveResponse.json();
      setProgress(100);
      setUploadState("complete");

      toast({ title: "Documento caricato!" });

      setTimeout(() => {
        navigate(`/d/${doc.shareId}`);
      }, 800);
    } catch (error) {
      setUploadState("idle");
      setFile(null);
      toast({
        title: "Accedi per caricare",
        description: "Effettua il login per caricare documenti",
      });
      setTimeout(() => {
        navigate("/auth");
      }, 1500);
    }
  };

  const freeFeatures = [
    "Upload 1 documento",
    "Link condivisibili",
    "Visualizzatore integrato",
    "Statistiche visualizzazioni",
  ];

  const premiumFeatures = [
    "Tutto del piano Free",
    "Documenti illimitati",
    "Cartelle condivisibili",
    "Firme NDA illimitate",
    "Analytics avanzate",
    "Setting Avanzati",
    "Rimozione branding",
  ];

  const projectRoomFeatures = [
    "Tutto del piano Premium",
    "Project Room illimitate",
    "Fundraising OS per startup",
    "Soft commitment tracking",
    "Investor analytics",
    "Pagina pubblica per investitori",
  ];

  const trustPoints = [
    { icon: Shield, title: "256-bit Encryption", description: "Crittografia di livello bancario per tutti i dati e i file." },
    { icon: Globe, title: "GDPR Compliant", description: "Piena conformita alle normative europee sulla privacy." },
    { icon: PenTool, title: "Firma Legalmente Vincolante", description: "NDA con valore legale riconosciuto." },
    { icon: Clock, title: "99.9% Uptime", description: "Infrastruttura affidabile, scalabile e sempre disponibile." },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-6xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-4">
            <FoolShareLogo size="md" linkTo="/" />

            <div className="hidden md:flex items-center gap-5">
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-home"
              >
                Home
              </button>
              <div className="relative group" data-testid="nav-come-funziona">
                <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Come funziona
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <div className="absolute top-full left-0 pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <div className="bg-popover border rounded-lg shadow-lg py-2 min-w-[200px]">
                    <button
                      onClick={() => scrollToSection("funzionalita")}
                      className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-funzionalita"
                    >
                      Funzionalita
                    </button>
                    <button
                      onClick={() => scrollToSection("sicurezza")}
                      className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-sicurezza"
                    >
                      Sicurezza
                    </button>
                    <button
                      onClick={() => scrollToSection("prezzi")}
                      className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-prezzi"
                    >
                      Prezzi
                    </button>
                    <a
                      href="https://fragmentalis.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-tecnologia"
                    >
                      Tecnologia
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <Link
                      href="/streamsafer"
                      className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-streamsafer"
                    >
                      Stream Safer
                    </Link>
                    <Link
                      href="/ma-marketplace"
                      className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-ma-marketplace"
                    >
                      M&A Marketplace
                    </Link>
                    <a
                      href="https://foolfarm.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-foolfarm"
                    >
                      Scopri FoolFarm
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <Link
                      href="/faq"
                      className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      data-testid="nav-sub-faq"
                    >
                      FAQ
                    </Link>
                  </div>
                </div>
              </div>
              <div className="relative group" data-testid="nav-progetti">
                <button className="text-sm font-medium transition-colors flex items-center gap-1" style={{ color: "hsl(var(--primary))" }}>
                  Progetti
                  <ChevronDown className="w-3 h-3" />
                </button>
                <div className="absolute top-full left-0 mt-1 w-48 bg-background border rounded-lg shadow-lg py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  <Link
                    href={user ? "/progetti" : "/auth"}
                    className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    data-testid="nav-sub-progetti-funding"
                  >
                    Progetti in Funding
                  </Link>
                  <Link
                    href="/ma-marketplace"
                    className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    data-testid="nav-sub-progetti-vendita"
                  >
                    Progetti in Vendita
                  </Link>
                </div>
              </div>
              <Link href="/utenti" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-community">
                Community
              </Link>
              <Link href="/contattaci" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-contattaci">
                Contattaci
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                data-testid="button-mobile-menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
              <ThemeToggle />
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm" data-testid="button-go-dashboard">
                    <LayoutDashboard className="w-3.5 h-3.5 mr-1" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/auth">
                    <Button variant="ghost" size="sm" data-testid="button-login">
                      Accedi
                    </Button>
                  </Link>
                  <Link href="/auth">
                    <Button size="sm" data-testid="button-signup">
                      Inizia gratis
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background/95 backdrop-blur-md">
            <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-1">
              <button
                onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2"
                data-testid="mobile-nav-home"
              >
                Home
              </button>
              <p className="text-xs font-semibold text-foreground pt-3 pb-1">Come funziona</p>
              <button
                onClick={() => { scrollToSection("funzionalita"); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2 pl-3"
                data-testid="mobile-nav-funzionalita"
              >
                Funzionalita
              </button>
              <button
                onClick={() => { scrollToSection("sicurezza"); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2 pl-3"
                data-testid="mobile-nav-sicurezza"
              >
                Sicurezza
              </button>
              <button
                onClick={() => { scrollToSection("prezzi"); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2 pl-3"
                data-testid="mobile-nav-prezzi"
              >
                Prezzi
              </button>
              <a
                href="https://fragmentalis.com"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 text-sm text-muted-foreground py-2 pl-3"
                data-testid="mobile-nav-tecnologia"
              >
                Tecnologia
                <ExternalLink className="w-3 h-3" />
              </a>
              <Link href="/streamsafer" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2 pl-3" data-testid="mobile-nav-streamsafer">
                Stream Safer
              </Link>
              <Link href="/ma-marketplace" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2 pl-3" data-testid="mobile-nav-ma-marketplace">
                M&A Marketplace
              </Link>
              <a
                href="https://foolfarm.com"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 text-sm text-muted-foreground py-2 pl-3"
                data-testid="mobile-nav-foolfarm"
              >
                Scopri FoolFarm
                <ExternalLink className="w-3 h-3" />
              </a>
              <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2 pl-3" data-testid="mobile-nav-faq">
                FAQ
              </Link>
              <Separator className="my-2" />
              <p className="text-sm font-medium py-2" style={{ color: "hsl(var(--primary))" }}>Progetti</p>
              <Link href={user ? "/progetti" : "/auth"} onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2 pl-3" data-testid="mobile-nav-progetti-funding">
                Progetti in Funding
              </Link>
              <Link href="/ma-marketplace" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2 pl-3" data-testid="mobile-nav-progetti-vendita">
                Progetti in Vendita
              </Link>
              <Link href="/utenti" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2" data-testid="mobile-nav-community">
                Community
              </Link>
              <Link href="/contattaci" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2" data-testid="mobile-nav-contattaci">
                Contattaci
              </Link>
            </div>
          </div>
        )}
      </nav>

      <main>
        <HeroSection user={user} scrollToSection={scrollToSection} />

        <section id="upload" className="py-20 px-6">
          <ScrollReveal>
          <div className="max-w-xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-semibold mb-2" style={{ letterSpacing: "-0.02em" }}>
                Carica il tuo primo documento
              </h2>
              <p className="text-muted-foreground text-sm">
                Trascina un file o clicca per selezionarlo dal tuo dispositivo
              </p>
            </div>
            <Card className="rounded-md">
              <CardContent className="p-0">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`
                    relative rounded-md transition-all duration-200
                    ${
                      dragActive
                        ? "bg-muted ring-2 ring-foreground ring-offset-2 ring-offset-background"
                        : "bg-muted/40"
                    }
                    ${uploadState !== "idle" ? "pointer-events-none" : "cursor-pointer"}
                  `}
                >
                  <div className="p-10">
                    {uploadState === "idle" && (
                      <>
                        <input
                          type="file"
                          accept=".pdf,.pptx,.ppt,.xlsx,.xls,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                          onChange={handleFileSelect}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          data-testid="input-file-upload-hero"
                        />
                        <div className="w-14 h-14 rounded-md bg-background border flex items-center justify-center mx-auto mb-5">
                          <Upload className="w-6 h-6" />
                        </div>
                        <p className="text-base font-medium mb-1.5 text-center">Trascina qui il tuo documento</p>
                        <p className="text-sm text-muted-foreground text-center">
                          oppure clicca per selezionare un file
                        </p>
                      </>
                    )}

                    {uploadState === "uploading" && file && (
                      <div className="space-y-5">
                        <div className="w-14 h-14 rounded-md bg-background border flex items-center justify-center mx-auto animate-pulse">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-sm truncate max-w-xs mx-auto">{file.name}</p>
                          <p className="text-xs text-muted-foreground mt-1.5">Caricamento in corso...</p>
                        </div>
                        <div className="max-w-xs mx-auto">
                          <Progress value={progress} className="h-1.5" />
                        </div>
                      </div>
                    )}

                    {uploadState === "complete" && file && (
                      <div className="space-y-4">
                        <div className="w-14 h-14 rounded-md bg-foreground flex items-center justify-center mx-auto">
                          <Check className="w-6 h-6 text-background" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-sm">Caricato con successo!</p>
                          <p className="text-xs text-muted-foreground mt-1">Reindirizzamento...</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            <p className="text-center text-xs text-muted-foreground mt-4">
              PDF, PowerPoint, Excel, Word - Fino a 50MB
            </p>
          </div>
          </ScrollReveal>
        </section>

        <section className="relative py-28 px-6 overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "linear-gradient(180deg, hsl(var(--primary) / 0.04) 0%, transparent 30%, transparent 70%, hsl(var(--primary) / 0.04) 100%)",
            }}
          />
          <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.2), transparent)" }} />
          <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.2), transparent)" }} />

          <div className="relative max-w-5xl mx-auto">
            <ScrollReveal>
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full mb-6" style={{ background: "hsl(var(--primary) / 0.08)", border: "1px solid hsl(var(--primary) / 0.15)" }}>
                <Rocket className="w-4 h-4" style={{ color: "hsl(var(--primary))" }} />
                <span className="text-sm font-semibold" style={{ color: "hsl(var(--primary))" }}>Fundraising OS</span>
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-5" style={{ letterSpacing: "-0.03em" }}>
                Il Marketplace delle Startup
                <br />
                <span className="text-muted-foreground">in Fundraising</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
                Esplora le startup italiane che stanno raccogliendo fondi su FoolShare.
                Data room sicure, NDA digitali e soft commitment tracking integrati.
              </p>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <Link href={user ? "/progetti" : "/auth"}>
                  <Button size="lg" className="h-12 px-8 rounded-full font-semibold shadow-lg" data-testid="button-explore-projects">
                    <Eye className="w-4 h-4 mr-2" />
                    Esplora tutti i progetti
                  </Button>
                </Link>
                <Link href={user ? "/project-rooms/new" : "/auth"}>
                  <Button variant="outline" size="lg" className="h-12 px-8 rounded-full" data-testid="button-cta-projects">
                    Pubblica il tuo progetto
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
            </ScrollReveal>

            {featuredRealProjects.length > 0 && (
              <>
                <div className="grid md:grid-cols-3 gap-6 mt-16">
                  {featuredRealProjects.map((project, index) => {
                    const targetCents = project.targetRaise || 0;
                    const progressPct = targetCents > 0 ? Math.round((project.totalCommitted / targetCents) * 100) : 0;
                    const stageColors: Record<string, string> = {
                      "Pre-Seed": "hsl(217 91% 60%)",
                      "Seed": "hsl(142 76% 36%)",
                      "Series A": "hsl(262 83% 58%)",
                      "Series B": "hsl(25 95% 53%)",
                    };
                    const stageColor = stageColors[project.stage || ""] || "hsl(var(--primary))";
                    const fmtAmount = (cents: number) => {
                      const v = cents / 100;
                      if (v >= 1_000_000) return `\u20AC${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
                      if (v >= 1_000) return `\u20AC${(v / 1_000).toFixed(0)}K`;
                      return `\u20AC${v.toFixed(0)}`;
                    };
                    return (
                      <ScrollReveal key={project.id} delay={index * 150}>
                        <Link href={user ? `/p/${project.shareId}` : "/auth"} className="block h-full">
                          <Card className="rounded-xl flex flex-col cursor-pointer h-full transition-all duration-300 md:hover:-translate-y-2 md:hover:shadow-xl border-2 border-transparent md:hover:border-primary/20">
                            <CardContent className="p-0 flex flex-col flex-1">
                              <div className="p-5 pb-0">
                                <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                                  {project.stage && (
                                    <span
                                      className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
                                      style={{ background: stageColor }}
                                      data-testid={`badge-stage-${index}`}
                                    >
                                      {project.stage}
                                    </span>
                                  )}
                                  {project.sector && (
                                    <span className="text-xs text-muted-foreground font-medium">{project.sector}</span>
                                  )}
                                </div>
                                <h3 className="text-xl font-bold mb-2" style={{ letterSpacing: "-0.02em" }} data-testid={`text-project-name-${index}`}>
                                  {project.name}
                                </h3>
                                {project.oneLiner && (
                                  <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                                    {project.oneLiner}
                                  </p>
                                )}
                              </div>
                              {targetCents > 0 && (
                                <div className="px-5 py-4 bg-muted/30 border-y">
                                  <div className="flex items-center justify-between gap-2 flex-wrap text-sm mb-2">
                                    <span className="text-muted-foreground">Raccolti</span>
                                    <span className="font-bold text-base">
                                      {fmtAmount(project.totalCommitted)}
                                      <span className="text-muted-foreground font-normal text-sm"> / {fmtAmount(targetCents)}</span>
                                    </span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-2.5 mb-2">
                                    <div
                                      className="h-2.5 rounded-full transition-all"
                                      style={{ width: `${Math.min(100, progressPct)}%`, background: stageColor }}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <span className="text-xs font-semibold" style={{ color: stageColor }}>{progressPct}% raggiunto</span>
                                    <span className="text-xs text-muted-foreground">
                                      {project.instrument || ""}
                                      {project.instrument && project.totalCommitments > 0 ? " \u00B7 " : ""}
                                      {project.totalCommitments > 0 ? `${project.totalCommitments} investitori` : ""}
                                    </span>
                                  </div>
                                </div>
                              )}
                              <div className="px-5 py-4 flex-1 flex items-end">
                                <div className="flex items-center justify-between w-full">
                                  <span className="text-xs text-muted-foreground">Scopri di piu</span>
                                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      </ScrollReveal>
                    );
                  })}
                </div>

                <ScrollReveal delay={300}>
                  <div className="text-center mt-12">
                    <Link href={user ? "/progetti" : "/auth"}>
                      <Button variant="ghost" className="text-base" data-testid="button-view-all-projects">
                        Vedi tutti i progetti in funding
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </ScrollReveal>
              </>
            )}
          </div>
        </section>

        <section id="funzionalita" className="py-28 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-20">
              <Badge variant="secondary" className="mb-4">
                Funzionalita
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Tutto cio di cui hai bisogno
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Strumenti professionali per condividere documenti, proteggere informazioni sensibili e gestire il tuo fundraising in modo strutturato.
              </p>
            </div>

            <div className="space-y-24">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <ScrollReveal direction="left">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Condivisione Sicura
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Proteggi i tuoi documenti con NDA digitali, firme elettroniche e accesso controllato.
                    Ogni file viene condiviso con un link unico e tracciabile, accessibile solo agli utenti autorizzati.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Link protetti con password
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Accesso limitato per email
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Blocco download e copia
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Condivisione documenti sicura
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
                <ScrollReveal direction="right" delay={150}>
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureSecurityImg}
                    alt="Condivisione documenti sicura"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-security"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <ScrollReveal direction="left" delay={150} className="order-2 lg:order-1">
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureAnalyticsImg}
                    alt="Analytics avanzati per documenti"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-analytics"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
                <ScrollReveal direction="right" className="order-1 lg:order-2">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Analytics Avanzati
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Monitora chi visualizza i tuoi documenti, per quanto tempo e da dove.
                    Ottieni insight strategici per ottimizzare presentazioni e fundraising.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Visualizzazioni in tempo reale
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Grafici giornalieri e settimanali
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Geolocalizzazione visitatori
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <ScrollReveal direction="left">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Data Room Professionale
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Organizza i tuoi documenti in cartelle strutturate con permessi granulari.
                    Perfetto per due diligence, investor relations e partnership.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Cartelle con link dedicati
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Permessi per cartella
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Organizzazione con tag
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Data room per documentazione aziendale
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
                <ScrollReveal direction="right" delay={150}>
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureDataroomImg}
                    alt="Data room per organizzazione documenti"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-dataroom"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <ScrollReveal direction="left" delay={150} className="order-2 lg:order-1">
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureNdaImg}
                    alt="Firma NDA digitale legalmente vincolante"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-nda"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
                <ScrollReveal direction="right" className="order-1 lg:order-2">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <PenTool className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Firma NDA Digitale
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Richiedi la firma di NDA legalmente vincolanti prima dell'accesso ai documenti.
                    Template standard IT/EN incluso o caricamento di NDA personalizzati.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Template NDA bilingue incluso
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Caricamento NDA personalizzato
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Firma elettronica certificata
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <ScrollReveal direction="left">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <Rocket className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Fundraising & M&A
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Apri una Project Room dedicata, presenta la tua startup e gestisci il fundraising in modo professionale.
                    Trasforma la condivisione documentale in uno strumento operativo per raccogliere capitali o per vendere la tua Startup.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Pagina progetto personalizzata
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Data Room integrata
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Raccolta soft commitment
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Tracking dei ticket
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Barra di avanzamento verso il target
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Investitori visibili o anonimi
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Tracking Provvigioni Advisor
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      M&A Project per vendere Startup
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
                <ScrollReveal direction="right" delay={150}>
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureFundraisingImg}
                    alt="Fundraising & M&A"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-fundraising"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center mt-20">
                <ScrollReveal direction="left">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <Bot className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    AI Agent Integrato
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Un assistente AI sempre disponibile che analizza automaticamente tutti i tuoi documenti caricati.
                    Chiedi qualsiasi cosa: contenuti, dati, posizioni dei file. L'AI conosce tutto dei tuoi documenti
                    e ti aiuta a trovare le informazioni che cerchi in pochi secondi.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Analisi automatica dei documenti caricati
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Risposte immediate sui contenuti
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Ricerca intelligente tra tutti i file
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Sempre disponibile nella dashboard
                    </li>
                  </ul>
                </div>
                </ScrollReveal>
                <ScrollReveal direction="right" delay={150}>
                <ParallaxImage>
                <div className="rounded-md border bg-card/50 p-3 overflow-hidden">
                  <img
                    src={featureAiAgentImg}
                    alt="AI Agent Integrato"
                    className="w-full rounded-md transition-transform duration-500 md:hover:scale-[1.02]"
                    data-testid="img-feature-ai-agent"
                  />
                </div>
                </ParallaxImage>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        <section className="py-28 px-6 bg-muted/20">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Come funziona
              </h2>
              <p className="text-lg text-muted-foreground">Tre semplici passaggi per condividere i tuoi documenti</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 relative">
              <div className="hidden md:block absolute top-10 left-[20%] right-[20%] h-px bg-border" />

              <ScrollReveal delay={0}>
              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  1
                </div>
                <h3 className="font-semibold mb-2">Carica</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Trascina il tuo documento o selezionalo dal dispositivo
                </p>
              </div>
              </ScrollReveal>

              <ScrollReveal delay={150}>
              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  2
                </div>
                <h3 className="font-semibold mb-2">Configura</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Imposta visibilita, permessi e richiedi firma NDA
                </p>
              </div>
              </ScrollReveal>

              <ScrollReveal delay={300}>
              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  3
                </div>
                <h3 className="font-semibold mb-2">Condividi</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ottieni il link e monitora visualizzazioni e download
                </p>
              </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        <section id="sicurezza" className="py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4">
                Sicurezza
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Progettato per professionisti
                <br />
                <span className="text-muted-foreground">e aziende</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Sicurezza di livello enterprise per la protezione dei tuoi documenti piu sensibili.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustPoints.map((point, index) => {
                const Icon = point.icon;
                return (
                  <ScrollReveal key={index} delay={index * 100}>
                  <Card className="rounded-md text-center transition-all duration-300 md:hover:scale-[1.03] md:hover:shadow-lg">
                    <CardContent className="p-6">
                      <div className="w-11 h-11 rounded-md bg-muted flex items-center justify-center mx-auto mb-4">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1.5">{point.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{point.description}</p>
                    </CardContent>
                  </Card>
                  </ScrollReveal>
                );
              })}
            </div>

          </div>
        </section>

        <section id="prezzi" className="py-28 px-6 bg-muted/20">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4">
                Prezzi
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Inizia gratis, scala quando vuoi
              </h2>
              <p className="text-lg text-muted-foreground max-w-lg mx-auto">
                Prova tutte le funzionalità per 7 giorni, senza carta di credito. Poi scegli il piano più adatto a te.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-start">
              <ScrollReveal delay={0}>
              <Card className="rounded-md transition-all duration-300 md:hover:-translate-y-1 md:hover:shadow-lg">
                <CardContent className="p-7">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg">Free</h3>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€0</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">Perfetto per iniziare</p>
                  </div>
                  <div className="rounded-md p-3 mb-6" style={{ background: "hsl(var(--primary) / 0.06)", border: "1px solid hsl(var(--primary) / 0.12)" }}>
                    <div className="flex items-center gap-2 mb-1">
                      <Rocket className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                      <span className="text-sm font-semibold">7 giorni di prova completa</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Accedi a tutte le funzionalità Premium per 7 giorni. Poi decidi se passare a Premium o Project Room con ulteriori 3 giorni gratis.
                    </p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {freeFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/dashboard" : "/auth"} className="block">
                    <Button variant="outline" className="w-full" data-testid="button-plan-free">
                      {user ? "Vai alla Dashboard" : "Inizia gratis"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              </ScrollReveal>

              <ScrollReveal delay={150}>
              <Card className="rounded-md transition-all duration-300 md:hover:-translate-y-1 md:hover:shadow-lg">
                <CardContent className="p-7">
                  <div className="mb-6">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg">Premium</h3>
                      <Badge variant="secondary" className="text-[10px] no-default-hover-elevate no-default-active-elevate">3 GG gratis</Badge>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€49</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">Per professionisti</p>
                    <p className="text-xs font-medium mt-1" style={{ color: "hsl(var(--primary))" }}>Data Room completa</p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {premiumFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full" data-testid="button-plan-premium">
                      {user ? "Gestisci Piano" : "Prova gratis 3 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              </ScrollReveal>

              <ScrollReveal delay={300}>
              <Card className="rounded-md ring-2 ring-foreground relative transition-all duration-300 md:hover:-translate-y-1 md:hover:shadow-lg">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="default">Consigliato</Badge>
                </div>
                <CardContent className="p-7">
                  <div className="mb-6">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg">Project Room</h3>
                      <Badge variant="secondary" className="text-[10px] no-default-hover-elevate no-default-active-elevate">3 GG gratis</Badge>
                    </div>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€99</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">Per startup e fundraising</p>
                    <p className="text-xs font-medium mt-1" style={{ color: "hsl(var(--primary))" }}>Data Room + Fundraising OS</p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {projectRoomFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full" data-testid="button-plan-project-room">
                      {user ? "Gestisci Piano" : "Prova gratis 3 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              </ScrollReveal>
            </div>
          </div>
        </section>

        <section className="py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <ScrollReveal>
            <div className="text-center mb-10">
              <Badge variant="secondary" className="mb-4">Tecnologia Brevettata IT / EU / USA</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
                Serve una soluzione sicura per comunicare
                <br />
                <span className="text-muted-foreground">a prova di hacker e di intrusi?</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Scopri Fragmentalis: la tecnologia brevettata con Polverizzazione del Dato, Sicurezza Quantum Resistant e zero compromessi. Resistente al 99% di attacchi hacker.
              </p>
            </div>
            </ScrollReveal>

            <div className="grid md:grid-cols-2 gap-6">
              <ScrollReveal delay={0}>
              <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(145deg, #1a1a2e 0%, #0f0f1a 100%)" }}>
                <div className="p-8 sm:p-10">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400/80 mb-6">Tecnologia</p>
                  <div className="flex items-center gap-3 mb-5">
                    <Shield className="w-5 h-5 text-white/70" />
                    <span className="text-white font-semibold text-xl" style={{ letterSpacing: "-0.01em" }}>Fragmentalis</span>
                  </div>
                  <p className="text-white/60 text-[15px] leading-[1.7] mb-7">
                    FoolShare è basata sulla <span className="text-white font-medium">Polverizzazione del Dato</span> di
                    Fragmentalis: i dati vengono frantumati in frammenti crittografati
                    su nodi distribuiti. <span className="text-white font-medium">Matematicamente impossibile</span> ricostruirli.
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 mb-8">
                    <span className="text-white/50 text-[13px]">Brevetto IT / EU / USA</span>
                    <span className="text-white/50 text-[13px]">Zero single point of failure</span>
                    <span className="text-white/50 text-[13px]">Security by design</span>
                  </div>
                  <a
                    href="https://fragmentalis.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-medium text-white/90 transition-colors"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.2)", paddingBottom: "2px" }}
                    data-testid="link-fragmentalis"
                  >
                    fragmentalis.com
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              </ScrollReveal>

              <ScrollReveal delay={200}>
              <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(145deg, #1a1a2e 0%, #0f0f1a 100%)" }}>
                <div className="p-8 sm:p-10 flex flex-col h-full">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-400/80 mb-6">Mobile Communicator</p>
                  <div className="flex items-center gap-3 mb-1">
                    <Lock className="w-5 h-5 text-white/70" />
                    <span className="text-white font-semibold text-xl" style={{ letterSpacing: "-0.01em" }}>StreamSafer</span>
                  </div>
                  <p className="text-white/60 text-[15px] leading-[1.7] mb-5 mt-4">
                    Il comunicatore aziendale sicuro. Resistente al <span className="text-white font-medium">99% di data leak e
                    attacchi hacker</span>. Crittografia post-quantistica su architettura Fragmentalis.
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 mb-6">
                    <span className="text-white/50 text-[13px]">Anti data leak 99%</span>
                    <span className="text-white/50 text-[13px]">E2E Encryption</span>
                    <span className="text-white/50 text-[13px]">Mobile-first</span>
                  </div>
                  <div className="mt-auto rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
                    <iframe
                      src="https://www.youtube.com/embed/NPKMP_7GWTc"
                      title="StreamSafer"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full aspect-video"
                      data-testid="video-streamsafer"
                    />
                  </div>
                </div>
              </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        <section className="relative py-32 px-6 overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "radial-gradient(ellipse 60% 50% at 50% 50%, hsl(var(--primary) / 0.04), transparent 70%)",
            }}
          />
          <ScrollReveal>
          <div className="relative max-w-3xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
              Pronto a condividere
              <br />
              <span className="text-muted-foreground">in modo professionale?</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              Inizia subito, e gratuito. Nessuna carta di credito richiesta.
            </p>
            <Link href={user ? "/dashboard" : "/auth"}>
              <Button size="lg" data-testid="button-cta-bottom">
                {user ? "Vai alla Dashboard" : "Inizia gratis"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
          </ScrollReveal>
        </section>

        <section id="contatti" className="py-28 px-6 bg-muted/20">
          <ScrollReveal>
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <Badge variant="secondary" className="mb-4">Contatti</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Sei interessato alla tecnologia FoolShare?
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Compila il form e il nostro team ti ricontatterà per una consulenza personalizzata.
              </p>
            </div>

            {contactSent ? (
              <Card className="rounded-md max-w-lg mx-auto">
                <CardContent className="p-10 text-center">
                  <div className="w-14 h-14 rounded-full mx-auto mb-5 flex items-center justify-center" style={{ background: "hsl(var(--primary) / 0.1)" }}>
                    <Check className="w-7 h-7" style={{ color: "hsl(var(--primary))" }} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Messaggio inviato</h3>
                  <p className="text-muted-foreground text-sm">
                    Grazie per il tuo interesse. Ti ricontatteremo al più presto.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="rounded-md max-w-lg mx-auto">
                <CardContent className="p-7 sm:p-8">
                  <form
                    data-testid="form-contact-foolshare"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!contactPrivacy) {
                        toast({ title: "Accetta la privacy policy per continuare", variant: "destructive" });
                        return;
                      }
                      setContactSending(true);
                      try {
                        const res = await fetch("/api/contact", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ ...contactForm, privacy: true, source: "foolshare" }),
                        });
                        if (!res.ok) throw new Error();
                        setContactSent(true);
                      } catch {
                        toast({ title: "Errore nell'invio. Riprova.", variant: "destructive" });
                      } finally {
                        setContactSending(false);
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Nome e Cognome *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.fullName}
                          onChange={(e) => setContactForm(p => ({ ...p, fullName: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-fullname"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Azienda *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.company}
                          onChange={(e) => setContactForm(p => ({ ...p, company: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-company"
                        />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Email *</label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm(p => ({ ...p, email: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-email"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Telefono</label>
                        <input
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm(p => ({ ...p, phone: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-phone"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Messaggio *</label>
                      <textarea
                        required
                        rows={4}
                        value={contactForm.message}
                        onChange={(e) => setContactForm(p => ({ ...p, message: e.target.value }))}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        data-testid="input-contact-message"
                      />
                    </div>
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        id="contact-privacy"
                        checked={contactPrivacy}
                        onChange={(e) => setContactPrivacy(e.target.checked)}
                        className="mt-1 shrink-0"
                        data-testid="checkbox-contact-privacy"
                      />
                      <label htmlFor="contact-privacy" className="text-xs text-muted-foreground leading-relaxed">
                        Acconsento al trattamento dei miei dati personali ai sensi del GDPR per essere ricontattato in merito alla mia richiesta.
                      </label>
                    </div>
                    <Button type="submit" className="w-full" disabled={contactSending} data-testid="button-contact-submit">
                      {contactSending ? "Invio in corso..." : "Invia messaggio"}
                      {!contactSending && <Send className="w-4 h-4 ml-2" />}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
          </ScrollReveal>
        </section>
      </main>

      <ScrollReveal threshold={0.05}>
      <footer className="border-t py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="mb-4">
                <FoolShareLogo size="sm" />
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                La piattaforma professionale per la condivisione sicura di documenti.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Prodotto</h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => scrollToSection("funzionalita")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-funzionalita"
                  >
                    Funzionalita
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("prezzi")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-prezzi"
                  >
                    Prezzi
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("sicurezza")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-sicurezza"
                  >
                    Sicurezza
                  </button>
                </li>
                <li>
                  <Link href={user ? "/progetti" : "/auth"} className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-progetti-funding">
                    Progetti in Funding
                  </Link>
                </li>
                <li>
                  <Link href="/ma-marketplace" className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-progetti-vendita">
                    Progetti in Vendita
                  </Link>
                </li>
                <li>
                  <Link href="/utenti" className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-community">
                    Community
                  </Link>
                </li>
                <li>
                  <Link href="/streamsafer" className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-streamsafer">
                    StreamSafer
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Legale</h4>
              <ul className="space-y-2">
                <li>
                  <span className="text-sm text-muted-foreground">Privacy</span>
                </li>
                <li>
                  <span className="text-sm text-muted-foreground">Termini</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Supporto</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/contattaci" className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-contattaci">Contattaci</Link>
                </li>
                <li>
                  <Link href="/faq" className="text-sm text-muted-foreground transition-colors" data-testid="footer-link-faq">FAQ</Link>
                </li>
              </ul>
            </div>
          </div>

          <Separator className="mb-8" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
            </p>
          </div>
        </div>
      </footer>
      </ScrollReveal>
    </div>
  );
}
