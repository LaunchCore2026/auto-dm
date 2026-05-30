import { useState, useRef, useEffect } from "react";
import {
  useListConversations, useGetConversation, useListMessages, useSendMessage,
  useGenerateAiReply, useMarkConversationQualified, useMarkConversationBooked,
  useUpdateConversation, getListConversationsQueryKey, getListMessagesQueryKey,
  getGetConversationQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Search, Send, Bot, CheckCircle, Calendar, MessageSquare, User } from "lucide-react";
import type { Conversation } from "@workspace/api-client-react";

const sentimentBadge: Record<string, string> = {
  hot: "bg-red-500/20 text-red-400 border-red-500/30",
  warm: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  cold: "bg-sky-500/20 text-sky-400 border-sky-500/30",
  angry: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  support: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
};

const statusColors: Record<string, string> = {
  new: "bg-slate-500/20 text-slate-400",
  contacted: "bg-blue-500/20 text-blue-400",
  qualified: "bg-violet-500/20 text-violet-400",
  booked: "bg-emerald-500/20 text-emerald-400",
  open: "bg-amber-500/20 text-amber-400",
};

function ConversationItem({ conv, isSelected, onClick }: { conv: Conversation; isSelected: boolean; onClick: () => void }) {
  const lead = (conv as any).lead;
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 border-b border-border/30 hover:bg-muted/30 transition-colors ${isSelected ? "bg-muted/50 border-l-2 border-l-primary" : ""}`}
      data-testid={`button-conversation-${conv.id}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0 mt-0.5">
          {lead?.name?.charAt(0)?.toUpperCase() ?? "?"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <p className="font-medium text-sm truncate">{lead?.name ?? "Unknown"}</p>
            {conv.sentiment && (
              <Badge variant="outline" className={`text-xs border ml-1 flex-shrink-0 ${sentimentBadge[conv.sentiment] ?? ""}`}>
                {conv.sentiment}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground capitalize">{conv.channel} · {conv.status}</p>
        </div>
      </div>
    </button>
  );
}

function ChatPanel({ convId }: { convId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [aiSuggestion, setAiSuggestion] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conv } = useGetConversation(convId, { query: { queryKey: getGetConversationQueryKey(convId) } });
  const { data: messages, isLoading } = useListMessages(convId, { query: { queryKey: getListMessagesQueryKey(convId) } });
  const sendMsg = useSendMessage();
  const genAi = useGenerateAiReply();
  const qualify = useMarkConversationQualified();
  const book = useMarkConversationBooked();
  const update = useUpdateConversation();

  const lead = (conv as any)?.lead;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!message.trim()) return;
    sendMsg.mutate(
      { id: convId, data: { sender: "user", content: message, isAi: false } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListMessagesQueryKey(convId) });
          setMessage("");
          setAiSuggestion("");
        },
        onError: () => toast({ title: "Failed to send", variant: "destructive" }),
      }
    );
  };

  const handleAiReply = () => {
    genAi.mutate(
      { id: convId },
      {
        onSuccess: (result) => {
          setAiSuggestion(result.reply);
          setMessage(result.reply);
        },
        onError: () => toast({ title: "AI reply failed", variant: "destructive" }),
      }
    );
  };

  const handleQualify = () => {
    qualify.mutate({ id: convId }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
        qc.invalidateQueries({ queryKey: getListConversationsQueryKey() });
        toast({ title: "Marked as qualified" });
      },
    });
  };

  const handleBook = () => {
    book.mutate({ id: convId }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
        qc.invalidateQueries({ queryKey: getListConversationsQueryKey() });
        toast({ title: "Marked as booked" });
      },
    });
  };

  const handleSentimentChange = (sentiment: string) => {
    update.mutate({ id: convId, data: { sentiment } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) }),
    });
  };

  return (
    <div className="flex h-full">
      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border/50 flex items-center gap-3 flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
            {lead?.name?.charAt(0)?.toUpperCase() ?? "?"}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-sm">{lead?.name ?? "Unknown"}</p>
            <p className="text-xs text-muted-foreground capitalize">{conv?.channel} · {conv?.status}</p>
          </div>
          {conv?.sentiment && (
            <Badge variant="outline" className={`text-xs border ${sentimentBadge[conv.sentiment] ?? ""}`}>{conv.sentiment}</Badge>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-3/4" />)}
            </div>
          ) : messages && messages.length > 0 ? messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === "lead" ? "justify-start" : "justify-end"}`} data-testid={`message-${msg.id}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                msg.sender === "lead"
                  ? "bg-muted text-foreground rounded-tl-sm"
                  : msg.isAi
                  ? "bg-primary/20 text-primary-foreground border border-primary/30 rounded-tr-sm"
                  : "bg-primary text-primary-foreground rounded-tr-sm"
              }`}>
                {msg.isAi && <p className="text-xs opacity-60 mb-1 font-medium">AI</p>}
                <p>{msg.content}</p>
              </div>
            </div>
          )) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No messages yet</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* AI suggestion hint */}
        {aiSuggestion && (
          <div className="px-4 py-2 bg-primary/5 border-t border-primary/20 text-xs text-primary/70 flex items-center gap-2">
            <Bot className="h-3.5 w-3.5" />
            <span>AI suggestion loaded into reply box</span>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-border/50 flex gap-2 flex-shrink-0">
          <Input
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Type a message..."
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
            className="flex-1"
            data-testid="input-message"
          />
          <Button variant="outline" size="sm" onClick={handleAiReply} disabled={genAi.isPending} data-testid="button-ai-reply">
            <Bot className="h-4 w-4 mr-1" /> {genAi.isPending ? "..." : "AI Suggest"}
          </Button>
          <Button size="sm" onClick={handleSend} disabled={sendMsg.isPending || !message.trim()} data-testid="button-send-message">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Lead Profile Panel */}
      <div className="w-64 border-l border-border/50 flex flex-col flex-shrink-0 overflow-y-auto">
        <div className="p-4 border-b border-border/50">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Contact Profile</p>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-lg font-bold text-primary">
              {lead?.name?.charAt(0)?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-semibold text-sm">{lead?.name ?? "Unknown"}</p>
              {lead?.email && <p className="text-xs text-muted-foreground truncate">{lead.email}</p>}
            </div>
          </div>
          {lead?.phone && <p className="text-xs text-muted-foreground mb-1">{lead.phone}</p>}
          {lead?.businessType && <p className="text-xs text-muted-foreground">{lead.businessType}</p>}
        </div>

        <div className="p-4 border-b border-border/50">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Lead Score</p>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${lead?.leadScore >= 70 ? "bg-red-500" : lead?.leadScore >= 40 ? "bg-amber-500" : "bg-sky-500"}`}
                style={{ width: `${lead?.leadScore ?? 0}%` }}
              />
            </div>
            <span className="text-sm font-bold font-mono">{lead?.leadScore ?? 0}</span>
          </div>
        </div>

        <div className="p-4 border-b border-border/50 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Sentiment</p>
          <Select value={conv?.sentiment ?? "cold"} onValueChange={handleSentimentChange}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["hot","warm","cold","angry","support"].map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {lead?.interestedService && (
          <div className="p-4 border-b border-border/50">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Service Interest</p>
            <p className="text-sm">{lead.interestedService}</p>
          </div>
        )}

        {lead?.budget && (
          <div className="p-4 border-b border-border/50">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Budget</p>
            <p className="text-sm">{lead.budget}</p>
          </div>
        )}

        <div className="p-4 space-y-2 mt-auto">
          {!conv?.isQualified && (
            <Button size="sm" variant="outline" className="w-full text-violet-400 border-violet-500/30 hover:bg-violet-500/10" onClick={handleQualify} disabled={qualify.isPending} data-testid="button-mark-qualified">
              <CheckCircle className="h-3.5 w-3.5 mr-1.5" /> Mark Qualified
            </Button>
          )}
          {conv?.isQualified && !conv?.isBooked && (
            <Button size="sm" variant="outline" className="w-full text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10" onClick={handleBook} disabled={book.isPending} data-testid="button-mark-booked">
              <Calendar className="h-3.5 w-3.5 mr-1.5" /> Mark Booked
            </Button>
          )}
          {conv?.isQualified && <Badge className="w-full justify-center bg-violet-500/20 text-violet-400 border-violet-500/30">Qualified</Badge>}
          {conv?.isBooked && <Badge className="w-full justify-center bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Booked</Badge>}
        </div>
      </div>
    </div>
  );
}

export default function Inbox() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data: conversations, isLoading } = useListConversations();

  const filtered = conversations?.filter(c => {
    if (!search) return true;
    const lead = (c as any).lead;
    return lead?.name?.toLowerCase().includes(search.toLowerCase());
  });

  useEffect(() => {
    if (!selectedId && filtered && filtered.length > 0) {
      setSelectedId(filtered[0].id);
    }
  }, [conversations]);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-72 flex-shrink-0 border-r border-border/50 flex flex-col bg-card/50">
        <div className="p-3 border-b border-border/50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9 h-8 text-sm" placeholder="Search conversations..." value={search} onChange={e => setSearch(e.target.value)} data-testid="input-search-conversations" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-3 space-y-2">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : filtered && filtered.length > 0 ? (
            filtered.map(conv => (
              <ConversationItem
                key={conv.id}
                conv={conv}
                isSelected={selectedId === conv.id}
                onClick={() => setSelectedId(conv.id)}
              />
            ))
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No conversations</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat */}
      <div className="flex-1 overflow-hidden">
        {selectedId ? (
          <ChatPanel convId={selectedId} />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>Select a conversation</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
