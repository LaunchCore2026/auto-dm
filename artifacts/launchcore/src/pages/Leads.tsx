import { useState } from "react";
import { useListLeads, useCreateLead, useUpdateLead, useDeleteLead, getListLeadsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Users, Search, Plus, Pencil, Trash2 } from "lucide-react";
import type { Lead } from "@workspace/api-client-react";

const sentimentBadge: Record<string, string> = {
  hot: "bg-red-500/20 text-red-400 border-red-500/30",
  warm: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  cold: "bg-sky-500/20 text-sky-400 border-sky-500/30",
  angry: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  support: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
};

const statusBadge: Record<string, string> = {
  new: "bg-slate-500/20 text-slate-400 border-slate-500/30",
  contacted: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  qualified: "bg-violet-500/20 text-violet-400 border-violet-500/30",
  booked: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  closed: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  lost: "bg-red-500/20 text-red-400 border-red-500/30",
};

function LeadForm({ lead, onClose }: { lead?: Lead; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateLead();
  const update = useUpdateLead();

  const form = useForm({
    defaultValues: {
      name: lead?.name ?? "",
      email: lead?.email ?? "",
      phone: lead?.phone ?? "",
      channel: lead?.channel ?? "website",
      source: lead?.source ?? "organic",
      businessType: lead?.businessType ?? "",
      interestedService: lead?.interestedService ?? "",
      budget: lead?.budget ?? "",
      timeline: lead?.timeline ?? "",
      status: lead?.status ?? "new",
      sentiment: lead?.sentiment ?? "cold",
      notes: lead?.notes ?? "",
    },
  });

  const onSubmit = form.handleSubmit((data) => {
    const onSuccess = () => {
      qc.invalidateQueries({ queryKey: getListLeadsQueryKey() });
      toast({ title: lead ? "Lead updated" : "Lead created" });
      onClose();
    };
    const onError = () => toast({ title: "Error", variant: "destructive" });

    if (lead) {
      update.mutate({ id: lead.id, data }, { onSuccess, onError });
    } else {
      create.mutate({ data }, { onSuccess, onError });
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} placeholder="Full name" data-testid="input-lead-name" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem><FormLabel>Email</FormLabel><FormControl><Input {...field} value={field.value ?? ""} type="email" placeholder="email@company.com" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="+1 555 0100" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="channel" render={({ field }) => (
            <FormItem><FormLabel>Channel</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {["instagram","facebook","whatsapp","sms","website","email"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="businessType" render={({ field }) => (
            <FormItem><FormLabel>Business Type</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="SaaS, Agency..." /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="interestedService" render={({ field }) => (
            <FormItem><FormLabel>Interested Service</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="AI Automation..." /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="budget" render={({ field }) => (
            <FormItem><FormLabel>Budget</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="$1,000-$5,000/mo" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="timeline" render={({ field }) => (
            <FormItem><FormLabel>Timeline</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="1-3 months" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {["new","contacted","qualified","booked","closed","lost"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="sentiment" render={({ field }) => (
            <FormItem><FormLabel>Sentiment</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {["hot","warm","cold","angry","support"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="Internal notes..." /></FormControl></FormItem>
        )} />
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-save-lead">
            {lead ? "Update Lead" : "Create Lead"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Leads() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [dialogLead, setDialogLead] = useState<Lead | null | "new">(null);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: leads, isLoading } = useListLeads({
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(sentimentFilter !== "all" ? { sentiment: sentimentFilter } : {}),
    ...(search ? { search } : {}),
  });

  const deleteLead = useDeleteLead();

  const handleDelete = (id: number) => {
    deleteLead.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        toast({ title: "Lead deleted" });
      },
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CRM Leads</h1>
          <p className="text-muted-foreground mt-1">All captured leads and their qualification status</p>
        </div>
        <Button onClick={() => setDialogLead("new")} data-testid="button-add-lead">
          <Plus className="h-4 w-4 mr-2" /> New Lead
        </Button>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} data-testid="input-search-leads" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {["new","contacted","qualified","booked","closed","lost"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sentimentFilter} onValueChange={setSentimentFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Sentiment" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sentiment</SelectItem>
                {["hot","warm","cold","angry","support"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Contact</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Channel</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Service</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Score</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Sentiment</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                    <th className="py-3 px-4" />
                  </tr>
                </thead>
                <tbody>
                  {leads && leads.length > 0 ? leads.map((lead) => (
                    <tr key={lead.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors" data-testid={`row-lead-${lead.id}`}>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium">{lead.name}</p>
                          {lead.businessType && <p className="text-xs text-muted-foreground">{lead.businessType}</p>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        <div className="text-xs">
                          {lead.email && <p>{lead.email}</p>}
                          {lead.phone && <p>{lead.phone}</p>}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline" className="text-xs uppercase">{lead.channel}</Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-xs">{lead.interestedService ?? "—"}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full ${lead.leadScore >= 70 ? "bg-red-500" : lead.leadScore >= 40 ? "bg-amber-500" : "bg-sky-500"}`}
                              style={{ width: `${lead.leadScore}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono font-semibold">{lead.leadScore}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {lead.sentiment && (
                          <Badge variant="outline" className={`text-xs border ${sentimentBadge[lead.sentiment] ?? ""}`}>
                            {lead.sentiment}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline" className={`text-xs border ${statusBadge[lead.status] ?? ""}`}>
                          {lead.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDialogLead(lead)} data-testid={`button-edit-lead-${lead.id}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(lead.id)} data-testid={`button-delete-lead-${lead.id}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-muted-foreground">
                        <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
                        <p>No leads found</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogLead !== null} onOpenChange={(o) => !o && setDialogLead(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogLead === "new" ? "New Lead" : "Edit Lead"}</DialogTitle>
          </DialogHeader>
          <LeadForm lead={dialogLead !== "new" && dialogLead !== null ? dialogLead : undefined} onClose={() => setDialogLead(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
