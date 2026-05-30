import { useListIntegrations, useUpdateIntegration, getListIntegrationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { SiInstagram, SiFacebook, SiWhatsapp } from "react-icons/si";
import { MessageSquare, Mail, Globe, CheckCircle, XCircle, Clock, Settings, Plug } from "lucide-react";
import type { Integration } from "@workspace/api-client-react";

const channelIcons: Record<string, React.ElementType> = {
  instagram: SiInstagram,
  facebook: SiFacebook,
  whatsapp: SiWhatsapp,
  sms: MessageSquare,
  website: Globe,
  email: Mail,
};

const channelColors: Record<string, string> = {
  instagram: "text-pink-400",
  facebook: "text-blue-500",
  whatsapp: "text-emerald-400",
  sms: "text-violet-400",
  website: "text-sky-400",
  email: "text-amber-400",
};

const channelBg: Record<string, string> = {
  instagram: "bg-pink-500/10",
  facebook: "bg-blue-500/10",
  whatsapp: "bg-emerald-500/10",
  sms: "bg-violet-500/10",
  website: "bg-sky-500/10",
  email: "bg-amber-500/10",
};

// TODO: Replace with real OAuth flows when integrating Instagram/Facebook/WhatsApp APIs
const channelNotes: Record<string, string> = {
  instagram: "Connect via Instagram Graph API. Requires Facebook Business account.",
  facebook: "Connect via Facebook Messenger Platform API with webhook setup.",
  whatsapp: "Connect via WhatsApp Business API (Meta) or Twilio WhatsApp.",
  sms: "Connect via Twilio SMS API. Requires Twilio account and phone number.",
  website: "Embed the chat widget script on your website. No API key required.",
  email: "Email integration via SMTP/IMAP. Coming soon.",
};

function StatusBadge({ status }: { status: string }) {
  if (status === "connected") return (
    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs flex items-center gap-1">
      <CheckCircle className="h-3 w-3" /> Connected
    </Badge>
  );
  if (status === "coming_soon") return (
    <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs flex items-center gap-1">
      <Clock className="h-3 w-3" /> Coming Soon
    </Badge>
  );
  return (
    <Badge className="bg-muted text-muted-foreground border-border/50 text-xs flex items-center gap-1">
      <XCircle className="h-3 w-3" /> Not Connected
    </Badge>
  );
}

function IntegrationCard({ integration }: { integration: Integration }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const update = useUpdateIntegration();
  const Icon = channelIcons[integration.channel] ?? Globe;

  const handleToggle = () => {
    if (integration.comingSoon) return;
    const newStatus = integration.status === "connected" ? "not_connected" : "connected";
    update.mutate(
      { id: integration.id, data: { status: newStatus } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListIntegrationsQueryKey() });
          toast({ title: newStatus === "connected" ? `${integration.displayName} connected` : `${integration.displayName} disconnected` });
        },
      }
    );
  };

  return (
    <Card className="border-border/50 hover:border-border transition-colors" data-testid={`card-integration-${integration.id}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-12 h-12 rounded-xl ${channelBg[integration.channel] ?? "bg-muted"} flex items-center justify-center`}>
            <Icon className={`h-6 w-6 ${channelColors[integration.channel] ?? "text-muted-foreground"}`} />
          </div>
          <StatusBadge status={integration.status} />
        </div>
        <h3 className="font-semibold mb-1">{integration.displayName}</h3>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          {channelNotes[integration.channel]}
        </p>
        <div className="flex gap-2">
          {integration.comingSoon ? (
            <Button size="sm" variant="outline" className="flex-1 opacity-50" disabled>Coming Soon</Button>
          ) : integration.status === "connected" ? (
            <Button size="sm" variant="outline" className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={handleToggle} disabled={update.isPending} data-testid={`button-disconnect-${integration.channel}`}>
              Disconnect
            </Button>
          ) : (
            <Button size="sm" className="flex-1" onClick={handleToggle} disabled={update.isPending} data-testid={`button-connect-${integration.channel}`}>
              Connect
            </Button>
          )}
          <Button size="icon" variant="outline" className="h-8 w-8" disabled={integration.comingSoon}>
            <Settings className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Integrations() {
  const { data: integrations, isLoading } = useListIntegrations();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Channel Integrations</h1>
        <p className="text-muted-foreground mt-1">Connect your messaging channels to LaunchCore</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : integrations && integrations.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {integrations.map(integration => (
            <IntegrationCard key={integration.id} integration={integration} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <Plug className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p>No integrations available</p>
        </div>
      )}

      <Card className="border-border/50 bg-muted/20">
        <CardContent className="p-5">
          <h3 className="font-semibold mb-1 text-sm">Adding Real API Credentials</h3>
          <p className="text-sm text-muted-foreground">
            Connection state is currently simulated. To connect real channels:
            store API credentials in the Integrations database row (credentials field).
            Each channel has a TODO comment in the backend routes indicating where to plug in
            the real API client (Instagram Graph API, Twilio, Meta WhatsApp Business API, etc.).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
