import { useState } from "react";
import {
  useListAutomationFlows, useCreateAutomationFlow, useUpdateAutomationFlow,
  useDeleteAutomationFlow, useTestAutomationFlow, getListAutomationFlowsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Play, ChevronRight, GitMerge, Zap } from "lucide-react";
import type { AutomationFlow } from "@workspace/api-client-react";

const TRIGGERS = ["New Instagram message","Website chat message","Keyword received","Form submitted","Lead inactive","Appointment booked","Lead score above X"];
const CONDITIONS = ["Message contains keyword","Lead score above X","Service interest equals X","No reply after X days","Sentiment equals X"];
const ACTIONS = ["Send message","Ask qualification question","Update CRM field","Create opportunity","Send booking link","Start follow-up sequence","Notify admin"];

function FlowForm({ flow, onClose }: { flow?: AutomationFlow; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateAutomationFlow();
  const update = useUpdateAutomationFlow();

  const form = useForm({
    defaultValues: {
      name: flow?.name ?? "",
      trigger: flow?.trigger ?? TRIGGERS[0],
      triggerCondition: flow?.triggerCondition ?? "",
      condition: flow?.condition ?? "",
      action: flow?.action ?? ACTIONS[0],
      actionPayload: flow?.actionPayload ?? "",
      isActive: flow?.isActive ?? true,
    },
  });

  const onSubmit = form.handleSubmit((data) => {
    const payload = { ...data, triggerCondition: data.triggerCondition || null, condition: data.condition || null, actionPayload: data.actionPayload || null };
    const onSuccess = () => {
      qc.invalidateQueries({ queryKey: getListAutomationFlowsQueryKey() });
      toast({ title: flow ? "Flow updated" : "Flow created" });
      onClose();
    };
    if (flow) update.mutate({ id: flow.id, data: payload }, { onSuccess });
    else create.mutate({ data: payload }, { onSuccess });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Flow Name</FormLabel><FormControl><Input {...field} placeholder="e.g. Hot Lead Notify" data-testid="input-flow-name" /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="trigger" render={({ field }) => (
          <FormItem><FormLabel>Trigger</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>{TRIGGERS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </FormItem>
        )} />
        <FormField control={form.control} name="triggerCondition" render={({ field }) => (
          <FormItem><FormLabel>Trigger Condition (optional)</FormLabel><FormControl><Input {...field} placeholder="e.g. lead_score >= 70" /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="condition" render={({ field }) => (
          <FormItem><FormLabel>Filter Condition (optional)</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value ?? ""}>
              <FormControl><SelectTrigger><SelectValue placeholder="No condition" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {CONDITIONS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </FormItem>
        )} />
        <FormField control={form.control} name="action" render={({ field }) => (
          <FormItem><FormLabel>Action</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>{ACTIONS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
            </Select>
          </FormItem>
        )} />
        <FormField control={form.control} name="actionPayload" render={({ field }) => (
          <FormItem><FormLabel>Action Payload (optional)</FormLabel><FormControl><Input {...field} placeholder='{"template": "welcome"}' /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="isActive" render={({ field }) => (
          <FormItem className="flex items-center gap-3">
            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <FormLabel className="!mt-0">Active</FormLabel>
          </FormItem>
        )} />
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-save-flow">
            {flow ? "Update Flow" : "Create Flow"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Automations() {
  const [dialogFlow, setDialogFlow] = useState<AutomationFlow | null | "new">(null);
  const [testResult, setTestResult] = useState<{ flowId: number; steps: string[] } | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: flows, isLoading } = useListAutomationFlows();
  const deleteFlow = useDeleteAutomationFlow();
  const testFlow = useTestAutomationFlow();
  const toggleFlow = useUpdateAutomationFlow();

  const handleDelete = (id: number) => {
    deleteFlow.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAutomationFlowsQueryKey() });
        toast({ title: "Flow deleted" });
      },
    });
  };

  const handleTest = (id: number) => {
    testFlow.mutate({ id }, {
      onSuccess: (result) => setTestResult({ flowId: id, steps: result.steps }),
    });
  };

  const handleToggle = (flow: AutomationFlow) => {
    toggleFlow.mutate({ id: flow.id, data: { isActive: !flow.isActive } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListAutomationFlowsQueryKey() }),
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Automation Flows</h1>
          <p className="text-muted-foreground mt-1">Visual trigger-condition-action automation rules</p>
        </div>
        <Button onClick={() => setDialogFlow("new")} data-testid="button-add-flow">
          <Plus className="h-4 w-4 mr-2" /> New Flow
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : flows && flows.length > 0 ? (
        <div className="grid gap-4">
          {flows.map(flow => (
            <Card key={flow.id} className={`border-border/50 ${!flow.isActive ? "opacity-60" : ""}`} data-testid={`card-flow-${flow.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <h3 className="font-semibold">{flow.name}</h3>
                      <Badge variant="outline" className={`text-xs ${flow.isActive ? "text-emerald-400 border-emerald-500/30" : "text-muted-foreground"}`}>
                        {flow.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-400 rounded-lg px-3 py-1.5 text-xs font-medium border border-amber-500/20">
                        <Zap className="h-3 w-3" />
                        <span>{flow.trigger}</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      {flow.condition && (
                        <>
                          <div className="flex items-center gap-1.5 bg-blue-500/10 text-blue-400 rounded-lg px-3 py-1.5 text-xs font-medium border border-blue-500/20">
                            <span>{flow.condition}</span>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </>
                      )}
                      <div className="flex items-center gap-1.5 bg-primary/10 text-primary rounded-lg px-3 py-1.5 text-xs font-medium border border-primary/20">
                        <span>{flow.action}</span>
                      </div>
                    </div>
                    {flow.triggerCondition && (
                      <p className="text-xs text-muted-foreground mt-2">Condition: <code className="bg-muted px-1 rounded">{flow.triggerCondition}</code></p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Switch checked={flow.isActive} onCheckedChange={() => handleToggle(flow)} />
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleTest(flow.id)} data-testid={`button-test-flow-${flow.id}`}>
                      <Play className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setDialogFlow(flow)} data-testid={`button-edit-flow-${flow.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(flow.id)} data-testid={`button-delete-flow-${flow.id}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {testResult?.flowId === flow.id && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg border border-border/50">
                    <p className="text-xs font-semibold text-emerald-400 mb-2">Test Result:</p>
                    <ul className="space-y-1">
                      {testResult.steps.map((step, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                          <span className="text-emerald-400 mt-0.5">✓</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <GitMerge className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No automation flows yet</p>
          <p className="text-sm mt-1">Create your first flow to start automating</p>
        </div>
      )}

      <Dialog open={dialogFlow !== null} onOpenChange={(o) => !o && setDialogFlow(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialogFlow === "new" ? "New Automation Flow" : "Edit Flow"}</DialogTitle>
          </DialogHeader>
          <FlowForm flow={dialogFlow !== "new" && dialogFlow !== null ? dialogFlow : undefined} onClose={() => setDialogFlow(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
