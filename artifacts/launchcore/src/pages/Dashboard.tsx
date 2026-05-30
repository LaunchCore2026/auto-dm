import { useGetDashboardStats, useGetRecentConversations, useGetLeadScoreBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { MessageSquare, Users, Flame, Calendar, Clock, Bot } from "lucide-react";

const sentimentColors: Record<string, string> = {
  hot: "bg-red-500/20 text-red-400 border-red-500/30",
  warm: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  cold: "bg-sky-500/20 text-sky-400 border-sky-500/30",
  angry: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  support: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
};

const channelIcons: Record<string, string> = {
  instagram: "IG",
  facebook: "FB",
  whatsapp: "WA",
  sms: "SMS",
  website: "WEB",
  email: "EM",
};

function StatCard({ title, value, icon: Icon, color }: { title: string; value: number | undefined; icon: React.ElementType; color: string }) {
  return (
    <Card className="border-border/50 bg-card">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            {value === undefined ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-3xl font-bold mt-1">{value.toLocaleString()}</p>
            )}
          </div>
          <div className={`p-3 rounded-xl ${color}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats } = useGetDashboardStats();
  const { data: recent, isLoading: recentLoading } = useGetRecentConversations();
  const { data: breakdown } = useGetLeadScoreBreakdown();

  const chartData = breakdown
    ? [
        { name: "Hot", value: breakdown.hot, color: "#ef4444" },
        { name: "Warm", value: breakdown.warm, color: "#f59e0b" },
        { name: "Cold", value: breakdown.cold, color: "#38bdf8" },
      ]
    : [];

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Your messaging automation overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Total Conversations" value={stats?.totalConversations} icon={MessageSquare} color="bg-primary/10 text-primary" />
        <StatCard title="New Leads" value={stats?.newLeads} icon={Users} color="bg-violet-500/10 text-violet-400" />
        <StatCard title="Hot Leads" value={stats?.hotLeads} icon={Flame} color="bg-red-500/10 text-red-400" />
        <StatCard title="Booked Appointments" value={stats?.bookedAppointments} icon={Calendar} color="bg-emerald-500/10 text-emerald-400" />
        <StatCard title="Follow-ups Pending" value={stats?.followupsPending} icon={Clock} color="bg-amber-500/10 text-amber-400" />
        <StatCard title="AI Handled" value={stats?.aiHandledConversations} icon={Bot} color="bg-sky-500/10 text-sky-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Recent Conversations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recent && recent.length > 0 ? (
              <div className="divide-y divide-border/50">
                {recent.map((conv) => (
                  <div key={conv.id} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/30 transition-colors" data-testid={`row-conversation-${conv.id}`}>
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                      {channelIcons[conv.channel] ?? conv.channel.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{(conv as any).lead?.name ?? "Unknown Lead"}</p>
                      <p className="text-xs text-muted-foreground truncate">{conv.channel} · {conv.status}</p>
                    </div>
                    {conv.sentiment && (
                      <Badge variant="outline" className={`text-xs border ${sentimentColors[conv.sentiment] ?? ""}`}>
                        {conv.sentiment}
                      </Badge>
                    )}
                    {conv.isBooked && <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">Booked</Badge>}
                    {conv.isQualified && !conv.isBooked && <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30 text-xs">Qualified</Badge>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground">
                <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>No recent conversations</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Lead Score Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {breakdown ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={3}>
                      {chartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [val, ""]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {chartData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                        <span className="text-muted-foreground">{item.name} Leads</span>
                      </div>
                      <span className="font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <Skeleton className="h-48 w-full" />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
