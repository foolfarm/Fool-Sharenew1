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
import { Eye, Users } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { format, parseISO } from "date-fns";

interface VisitAnalyticsData {
  totalViews: number;
  uniqueViews: number;
  dailyViews: { date: string; views: number }[];
  countries: { country: string; views: number }[];
  accessTypes: { type: string; count: number }[];
  ndaAcceptances?: NdaAcceptanceRecord[];
}

interface NdaAcceptanceRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

interface ProjectRoomAnalyticsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: string | null;
  roomName: string;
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
      <span className="text-2xl font-bold" data-testid={`text-room-stat-${label.toLowerCase().replace(/\s+/g, '-')}`}>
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
      <div className="grid grid-cols-2 gap-4">
        {[1, 2].map((i) => (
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

const accessTypeLabels: Record<string, string> = {
  standard: "Standard",
  public: "Pubblico",
  password: "Password",
  email: "Email",
  nda: "NDA",
};

export function ProjectRoomAnalyticsModal({
  open,
  onOpenChange,
  roomId,
  roomName,
}: ProjectRoomAnalyticsModalProps) {
  const { data: analytics, isLoading } = useQuery<VisitAnalyticsData>({
    queryKey: ["/api/project-rooms", roomId, "visit-analytics"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/visit-analytics`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!roomId && open,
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
          Analytics per {roomName}
        </DialogDescription>
        <DialogHeader>
          <DialogTitle data-testid="text-room-analytics-title">
            Analytics: {roomName}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <LoadingSkeleton />
        ) : analytics ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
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
                        <linearGradient id="colorRoomViews" x1="0" y1="0" x2="0" y2="1">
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
                        fill="url(#colorRoomViews)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-48 flex items-center justify-center border rounded-lg bg-muted/20">
                  <p className="text-sm text-muted-foreground">Nessun dato disponibile</p>
                </div>
              )}
            </div>

            {analytics.accessTypes.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-3">Tipo di Accesso</h3>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tipo</TableHead>
                        <TableHead className="text-right">Accessi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.accessTypes.map((item) => (
                        <TableRow key={item.type} data-testid={`row-room-access-type-${item.type}`}>
                          <TableCell>{accessTypeLabels[item.type] || item.type}</TableCell>
                          <TableCell className="text-right">{item.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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
                        <TableRow key={item.country} data-testid={`row-room-country-${item.country}`}>
                          <TableCell>{item.country}</TableCell>
                          <TableCell className="text-right">{item.views}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="h-24 flex items-center justify-center border rounded-lg bg-muted/20">
                  <p className="text-sm text-muted-foreground">Nessun dato geografico disponibile</p>
                </div>
              )}
            </div>

            {analytics.ndaAcceptances && analytics.ndaAcceptances.length > 0 && (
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
                      {analytics.ndaAcceptances.map((item) => (
                        <TableRow key={item.id} data-testid={`row-room-nda-${item.id}`}>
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
          </div>
        ) : (
          <div className="h-48 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">Impossibile caricare le analytics</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
