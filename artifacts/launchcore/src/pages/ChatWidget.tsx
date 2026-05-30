import { useState } from "react";
import { useGetChatWidgetScript, useWidgetSendMessage } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Copy, Send, Bot, MessageSquare, Code2, CheckCheck } from "lucide-react";

type DemoMessage = { role: "user" | "bot"; text: string };

export default function ChatWidget() {
  const { data: scriptInfo, isLoading } = useGetChatWidgetScript();
  const sendWidget = useWidgetSendMessage();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [demoMessages, setDemoMessages] = useState<DemoMessage[]>([
    { role: "bot", text: "Hi! I'm here to help. What can I do for you today?" },
  ]);
  const [demoInput, setDemoInput] = useState("");
  const [sessionId] = useState(() => `demo-${Date.now()}`);

  const handleCopy = () => {
    if (scriptInfo?.embedCode) {
      navigator.clipboard.writeText(scriptInfo.embedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied to clipboard" });
    }
  };

  const handleDemoSend = () => {
    if (!demoInput.trim()) return;
    const userMsg = demoInput;
    setDemoInput("");
    setDemoMessages(prev => [...prev, { role: "user", text: userMsg }]);

    sendWidget.mutate(
      { data: { sessionId, message: userMsg, visitorName: "Demo Visitor", visitorEmail: null } },
      {
        onSuccess: (res) => {
          setDemoMessages(prev => [...prev, { role: "bot", text: res.reply }]);
        },
        onError: () => {
          setDemoMessages(prev => [...prev, { role: "bot", text: "Sorry, something went wrong. Please try again." }]);
        },
      }
    );
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Website Chat Widget</h1>
        <p className="text-muted-foreground mt-1">Embed an AI-powered chat bubble on any website</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Embed Code */}
        <div className="space-y-4">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary" /> Embed Code
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Paste this snippet into your website's HTML just before the closing <code className="bg-muted px-1 rounded text-xs">&lt;/body&gt;</code> tag.
              </p>
              {isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : scriptInfo ? (
                <div className="relative">
                  <pre className="bg-muted/50 border border-border/50 rounded-lg p-4 text-xs overflow-x-auto text-muted-foreground font-mono leading-relaxed">
                    <code>{scriptInfo.embedCode}</code>
                  </pre>
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={handleCopy}
                    data-testid="button-copy-embed"
                  >
                    {copied ? <CheckCheck className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="text-base">How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { step: "1", text: "Visitor opens chat bubble on your site" },
                { step: "2", text: "AI greets them and starts qualification" },
                { step: "3", text: "Lead data saved to your CRM automatically" },
                { step: "4", text: "AI answers questions using your knowledge base" },
                { step: "5", text: "Qualified leads receive booking link automatically" },
                { step: "6", text: "Full conversation history in your Inbox" },
              ].map(({ step, text }) => (
                <div key={step} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0 mt-0.5">
                    {step}
                  </div>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Live Demo */}
        <div>
          <Card className="border-border/50 h-full flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" /> Live Demo
                <Badge variant="outline" className="ml-auto text-xs text-emerald-400 border-emerald-500/30">AI Powered</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col flex-1 p-0">
              {/* Chat header */}
              <div className="px-4 py-3 border-y border-border/50 bg-primary/5 flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Support Bot</p>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <p className="text-xs text-muted-foreground">Online</p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-64 max-h-96">
                {demoMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "bot" && (
                      <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mr-2 flex-shrink-0 mt-1">
                        <Bot className="h-3.5 w-3.5 text-primary" />
                      </div>
                    )}
                    <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-muted text-foreground rounded-tl-sm"
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {sendWidget.isPending && (
                  <div className="flex justify-start">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mr-2 flex-shrink-0">
                      <Bot className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <div className="p-3 border-t border-border/50 flex gap-2">
                <Input
                  value={demoInput}
                  onChange={e => setDemoInput(e.target.value)}
                  placeholder="Try asking about pricing..."
                  onKeyDown={e => e.key === "Enter" && handleDemoSend()}
                  className="text-sm"
                  data-testid="input-demo-message"
                />
                <Button size="sm" onClick={handleDemoSend} disabled={sendWidget.isPending || !demoInput.trim()} data-testid="button-demo-send">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
