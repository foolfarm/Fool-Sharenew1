import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Eye, Users, Download } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { format, parseISO } from "date-fns";

interface AnalyticsData {
  totalViews: number;
  uniqueViews: number;
  downloads: number;
  dailyViews: { date: string; views: number }[];
  pageViews: { page: number; views: number }[];
  countries: { country: string; views: number }[];
  recentViews: { email: string | null; date: string; type: string }[];
  recentDownloads: { email: string | null; date: string }[];
}

interface NdaAcceptanceRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

interface SignatureRecordData {
  id: string;
  signerName: string | null;
  signerEmail: string;
  status: string;
  signedAt: string | null;
  createdAt: string;
}

interface AnalyticsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string | null;
  documentTitle: string;
}

function StatCard({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof Eye;
  value: number;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-background">
      <Icon className="w-5 h-5 text-teal-500 mb-2" />
      <span className="text-2xl font-bold" data-testid={`text-stat-${label.toLowerCase().replace(/\s+/g, '-')}`}>
        {value.toLocaleString()}
      </span>
      <span className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-48" />
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-32" />
    </div>
  );
}

export function AnalyticsModal({
  open,
  onOpenChange,
  documentId,
  documentTitle,
}: AnalyticsModalProps) {
  const { data: ndaAcceptances } = useQuery<NdaAcceptanceRecord[]>({
    queryKey: ["/api/documents", documentId, "nda-acceptances"],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${documentId}/nda-acceptances`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!documentId && open,
  });

  const { data: signatureRecords } = useQuery<SignatureRecordData[]>({
    queryKey: ["/api/documents", documentId, "signatures"],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${documentId}/signatures`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!documentId && open,
  });

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/documents", documentId, "analytics"],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${documentId}/analytics`);
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!documentId && open,
  });

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), "MMM d");
    } catch {
      return dateStr;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogDescription className="sr-only">
          View analytics for {documentTitle}
        </DialogDescription>
        <DialogHeader>
          <DialogTitle data-testid="text-analytics-title">
            Analytics: {documentTitle}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <LoadingSkeleton />
        ) : analytics ? (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <StatCard
                icon={Eye}
                value={analytics.totalViews}
                label="Views"
              />
              <StatCard
                icon={Users}
                value={analytics.uniqueViews}
                label="Unique Users"
              />
              <StatCard
                icon={Download}
                value={analytics.downloads}
                label="Downloads"
              />
            </div>

            <div>
              <h3 className="text-sm font-medium mb-3">Daily</h3>
              {analytics.dailyViews.length > 0 ? (
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={analytics.dailyViews}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={formatDate}
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        className="text-muted-foreground"
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        className="text-muted-foreground"
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                        }}
                        labelFormatter={formatDate}
                      />
                      <Area
                        type="monotone"
                        dataKey="views"
                        stroke="#14b8a6"
                        strokeWidth={2}
                        fill="url(#colorViews)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center border rounded-lg bg-muted/20">
                  <p className="text-sm text-muted-foreground">No data available</p>
                </div>
              )}
            </div>

            {analytics.pageViews.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Pages</h3>
                <div className="h-32 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.pageViews}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="page"
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => `Page ${v}`}
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                        }}
                        labelFormatter={(v) => `Page ${v}`}
                      />
                      <Bar dataKey="views" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div>
              <h3 className="text-sm font-medium mb-3">Geography</h3>
              {analytics.countries.length > 0 ? (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Country</TableHead>
                        <TableHead className="text-right">Unique Users</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.countries.map((item) => (
                        <TableRow key={item.country} data-testid={`row-country-${item.country}`}>
                          <TableCell>{item.country}</TableCell>
                          <TableCell className="text-right">{item.views}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="h-24 flex items-center justify-center border rounded-lg bg-muted/20">
                  <p className="text-sm text-muted-foreground">No geographic data available</p>
                </div>
              )}
            </div>

            {analytics.recentViews && analytics.recentViews.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Attivit&agrave; Recenti - Visualizzazioni</h3>
                <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Utente</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.recentViews.map((item, idx) => (
                        <TableRow key={`view-${idx}`} data-testid={`row-recent-view-${idx}`}>
                          <TableCell className="text-xs">
                            {item.date ? format(parseISO(item.date), "dd/MM/yyyy HH:mm") : "-"}
                          </TableCell>
                          <TableCell>{item.email || "Anonimo"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {analytics.recentDownloads && analytics.recentDownloads.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Attivit&agrave; Recenti - Download</h3>
                <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Utente</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.recentDownloads.map((item, idx) => (
                        <TableRow key={`dl-${idx}`} data-testid={`row-recent-download-${idx}`}>
                          <TableCell className="text-xs">
                            {item.date ? format(parseISO(item.date), "dd/MM/yyyy HH:mm") : "-"}
                          </TableCell>
                          <TableCell>{item.email || "Anonimo"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {ndaAcceptances && ndaAcceptances.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Accettazioni NDA</h3>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Cellulare</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ndaAcceptances.map((item) => (
                        <TableRow key={item.id} data-testid={`row-nda-acceptance-${item.id}`}>
                          <TableCell className="text-xs">
                            {item.createdAt ? format(parseISO(item.createdAt), "dd/MM/yyyy HH:mm") : "-"}
                          </TableCell>
                          <TableCell>{item.name}</TableCell>
                          <TableCell>{item.email}</TableCell>
                          <TableCell>{item.phone}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {signatureRecords && signatureRecords.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Firme NDA</h3>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Stato</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {signatureRecords.map((item) => (
                        <TableRow key={item.id} data-testid={`row-signature-${item.id}`}>
                          <TableCell className="text-xs">
                            {item.signedAt
                              ? format(parseISO(item.signedAt), "dd/MM/yyyy HH:mm")
                              : item.createdAt
                              ? format(parseISO(item.createdAt), "dd/MM/yyyy HH:mm")
                              : "-"}
                          </TableCell>
                          <TableCell>{item.signerName || "-"}</TableCell>
                          <TableCell>{item.signerEmail}</TableCell>
                          <TableCell>
                            <span className={`text-xs font-medium ${
                              item.status === "completed" ? "text-green-600" :
                              item.status === "pending" ? "text-yellow-600" :
                              "text-red-600"
                            }`}>
                              {item.status === "completed" ? "Firmato" :
                               item.status === "pending" ? "In attesa" :
                               item.status === "declined" ? "Rifiutato" :
                               item.status === "expired" ? "Scaduto" : item.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">Unable to load analytics</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
