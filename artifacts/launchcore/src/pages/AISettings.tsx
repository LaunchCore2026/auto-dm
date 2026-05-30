import { useEffect } from "react";
import { useGetAiSettings, useUpdateAiSettings, getGetAiSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormDescription } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Bot, Save, Info } from "lucide-react";

const TONES = [
  { value: "professional_friendly", label: "Professional & Friendly" },
  { value: "formal", label: "Formal & Corporate" },
  { value: "casual", label: "Casual & Conversational" },
  { value: "energetic", label: "Energetic & Enthusiastic" },
  { value: "empathetic", label: "Empathetic & Supportive" },
];

export default function AISettings() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: settings, isLoading } = useGetAiSettings();
  const update = useUpdateAiSettings();

  const form = useForm({
    defaultValues: {
      botName: "",
      toneOfVoice: "professional_friendly",
      businessDescription: "",
      servicesOffered: "",
      faqKnowledgeBase: "",
      bookingLink: "",
      fallbackMessage: "",
      humanHandoffRules: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        botName: settings.botName,
        toneOfVoice: settings.toneOfVoice,
        businessDescription: settings.businessDescription,
        servicesOffered: settings.servicesOffered,
        faqKnowledgeBase: settings.faqKnowledgeBase ?? "",
        bookingLink: settings.bookingLink ?? "",
        fallbackMessage: settings.fallbackMessage,
        humanHandoffRules: settings.humanHandoffRules ?? "",
      });
    }
  }, [settings]);

  const onSubmit = form.handleSubmit((data) => {
    update.mutate(
      { data: { ...data, faqKnowledgeBase: data.faqKnowledgeBase || null, bookingLink: data.bookingLink || null, humanHandoffRules: data.humanHandoffRules || null } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetAiSettingsQueryKey() });
          toast({ title: "AI settings saved" });
        },
        onError: () => toast({ title: "Failed to save", variant: "destructive" }),
      }
    );
  });

  if (isLoading) {
    return (
      <div className="p-8 space-y-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Assistant Settings</h1>
          <p className="text-muted-foreground mt-1">Configure how your AI assistant behaves across all channels</p>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20 flex items-center gap-1.5">
          <Bot className="h-3.5 w-3.5" /> AI Engine Active
        </Badge>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4">
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Bot Identity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="botName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bot Name</FormLabel>
                    <FormDescription className="text-xs">How the AI introduces itself</FormDescription>
                    <FormControl><Input {...field} placeholder="e.g. Alex" data-testid="input-bot-name" /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="toneOfVoice" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tone of Voice</FormLabel>
                    <FormDescription className="text-xs">Communication style</FormDescription>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        {TONES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Business Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="businessDescription" render={({ field }) => (
                <FormItem>
                  <FormLabel>Business Description</FormLabel>
                  <FormDescription className="text-xs">What your business does — used by the AI to contextualize responses</FormDescription>
                  <FormControl>
                    <Textarea {...field} placeholder="Describe your business, what you do, and who you serve..." rows={3} data-testid="input-business-description" />
                  </FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="servicesOffered" render={({ field }) => (
                <FormItem>
                  <FormLabel>Services Offered</FormLabel>
                  <FormDescription className="text-xs">List your main services or products</FormDescription>
                  <FormControl>
                    <Textarea {...field} placeholder="e.g. AI Lead Qualification, Automation Flows, CRM Integration..." rows={2} />
                  </FormControl>
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Knowledge & Fallback</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="faqKnowledgeBase" render={({ field }) => (
                <FormItem>
                  <FormLabel>Inline FAQ (optional)</FormLabel>
                  <FormDescription className="text-xs">Quick Q&A pairs the AI will reference. Use the Knowledge Base page for longer content.</FormDescription>
                  <FormControl>
                    <Textarea {...field} value={field.value ?? ""} placeholder={"Q: What are your hours?\nA: We're available Mon-Fri 9am-6pm EST.\n\nQ: Do you offer a free trial?\nA: Yes, 14 days free..."} rows={4} />
                  </FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="fallbackMessage" render={({ field }) => (
                <FormItem>
                  <FormLabel>Fallback Message</FormLabel>
                  <FormDescription className="text-xs">What the AI says when it can't answer a question</FormDescription>
                  <FormControl>
                    <Input {...field} placeholder="I'll connect you with a team member who can help..." data-testid="input-fallback-message" />
                  </FormControl>
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Booking & Handoff</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="bookingLink" render={({ field }) => (
                <FormItem>
                  <FormLabel>Booking Link</FormLabel>
                  <FormDescription className="text-xs">Calendly, Cal.com, or other booking URL. Sent automatically to qualified leads.</FormDescription>
                  <FormControl><Input {...field} value={field.value ?? ""} placeholder="https://calendly.com/yourname" type="url" /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="humanHandoffRules" render={({ field }) => (
                <FormItem>
                  <FormLabel>Human Handoff Rules</FormLabel>
                  <FormDescription className="text-xs">When should the AI escalate to a human agent?</FormDescription>
                  <FormControl>
                    <Textarea {...field} value={field.value ?? ""} placeholder={"Escalate when:\n- Lead requests human\n- Lead is frustrated\n- Enterprise deal over $10k\n- Sentiment is Angry"} rows={4} />
                  </FormControl>
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={update.isPending} data-testid="button-save-ai-settings">
              <Save className="h-4 w-4 mr-2" />
              {update.isPending ? "Saving..." : "Save Settings"}
            </Button>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" />
              <span>Changes apply to all new conversations immediately</span>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
