import { useState } from "react";
import {
  useListFollowupSequences, useCreateFollowupSequence, useUpdateFollowupSequence,
  useDeleteFollowupSequence, getListFollowupSequencesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm, useFieldArray } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, MessageCircle, Bot, Clock } from "lucide-react";
import type { FollowupSequence } from "@workspace/api-client-react";

function SequenceForm({ sequence, onClose }: { sequence?: FollowupSequence; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateFollowupSequence();
  const update = useUpdateFollowupSequence();

  const defaultSteps = (sequence as any)?.steps ?? [
    { stepOrder: 1, delayDays: 1, messageContent: "", isAiPersonalized: false },
  ];

  const form = useForm({
    defaultValues: {
      name: sequence?.name ?? "",
      triggerCondition: sequence?.triggerCondition ?? "",
      isActive: sequence?.isActive ?? true,
      steps: defaultSteps,
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "steps" });

  const onSubmit = form.handleSubmit((data) => {
    const steps = data.steps.map((s: any, i: number) => ({ ...s, stepOrder: i + 1 }));
    const onSuccess = () => {
      qc.invalidateQueries({ queryKey: getListFollowupSequencesQueryKey() });
      toast({ title: sequence ? "Sequence updated" : "Sequence created" });
      onClose();
    };
    if (sequence) update.mutate({ id: sequence.id, data: { ...data, steps } }, { onSuccess });
    else create.mutate({ data: { ...data, steps } }, { onSuccess });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>Sequence Name</FormLabel><FormControl><Input {...field} placeholder="e.g. Lead Nurture" data-testid="input-sequence-name" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="triggerCondition" render={({ field }) => (
            <FormItem><FormLabel>Trigger</FormLabel><FormControl><Input {...field} placeholder="e.g. no_reply_3_days" /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="isActive" render={({ field }) => (
          <FormItem className="flex items-center gap-2">
            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <FormLabel className="!mt-0">Active</FormLabel>
          </FormItem>
        )} />

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium">Steps</p>
            <Button type="button" size="sm" variant="outline" onClick={() => append({ stepOrder: fields.length + 1, delayDays: 1, messageContent: "", isAiPersonalized: false })}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Step
            </Button>
          </div>
          <div className="space-y-3">
            {fields.map((field, index) => (
              <div key={field.id} className="border border-border/50 rounded-lg p-3 space-y-2 bg-muted/20">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-xs">Day {form.watch(`steps.${index}.delayDays`)}</Badge>
                  <Button type="button" size="icon" variant="ghost" className="h-6 w-6 text-destructive hover:text-destructive" onClick={() => remove(index)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <FormField control={form.control} name={`steps.${index}.delayDays`} render={({ field: f }) => (
                    <FormItem><FormLabel className="text-xs">Delay (days)</FormLabel>
                      <FormControl><Input type="number" {...f} onChange={e => f.onChange(parseInt(e.target.value) || 1)} className="h-8 text-sm" /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`steps.${index}.isAiPersonalized`} render={({ field: f }) => (
                    <FormItem className="flex items-end gap-2 pb-1">
                      <FormControl><Switch checked={f.value} onCheckedChange={f.onChange} /></FormControl>
                      <FormLabel className="text-xs !mt-0 flex items-center gap-1"><Bot className="h-3 w-3" /> AI Personalized</FormLabel>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name={`steps.${index}.messageContent`} render={({ field: f }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea {...f} placeholder="Message content. Use {name}, {businessType}, etc." rows={2} className="text-sm resize-none" />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-save-sequence">Save Sequence</Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Form>
  );
}

export default function FollowupSequences() {
  const [dialogSeq, setDialogSeq] = useState<FollowupSequence | null | "new">(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: sequences, isLoading } = useListFollowupSequences();
  const deleteSeq = useDeleteFollowupSequence();
  const toggleSeq = useUpdateFollowupSequence();

  const handleDelete = (id: number) => {
    deleteSeq.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListFollowupSequencesQueryKey() });
        toast({ title: "Sequence deleted" });
      },
    });
  };

  const handleToggle = (seq: FollowupSequence) => {
    toggleSeq.mutate({ id: seq.id, data: { isActive: !seq.isActive } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListFollowupSequencesQueryKey() }),
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Follow-Up Sequences</h1>
          <p className="text-muted-foreground mt-1">Automated multi-step follow-up campaigns</p>
        </div>
        <Button onClick={() => setDialogSeq("new")} data-testid="button-add-sequence">
          <Plus className="h-4 w-4 mr-2" /> New Sequence
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : sequences && sequences.length > 0 ? (
        <div className="space-y-4">
          {sequences.map(seq => {
            const steps = (seq as any).steps ?? [];
            return (
              <Card key={seq.id} className={`border-border/50 ${!seq.isActive ? "opacity-60" : ""}`} data-testid={`card-sequence-${seq.id}`}>
                <CardHeader className="pb-3 pt-4 px-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold">{seq.name}</h3>
                      <Badge variant="outline" className={`text-xs ${seq.isActive ? "text-emerald-400 border-emerald-500/30" : "text-muted-foreground"}`}>
                        {seq.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="outline" className="text-xs text-muted-foreground border-border/50">
                        Trigger: {seq.triggerCondition}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Switch checked={seq.isActive} onCheckedChange={() => handleToggle(seq)} />
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setDialogSeq(seq)} data-testid={`button-edit-sequence-${seq.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(seq.id)} data-testid={`button-delete-sequence-${seq.id}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="px-5 pb-5">
                  {steps.length > 0 ? (
                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {steps.map((step: any, i: number) => (
                        <div key={step.id ?? i} className="flex-shrink-0 w-52 border border-border/50 rounded-lg p-3 bg-muted/20">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-xs font-semibold text-muted-foreground">Day {step.delayDays}</span>
                            {step.isAiPersonalized && (
                              <Badge className="text-xs bg-primary/10 text-primary border-primary/20 ml-auto">
                                <Bot className="h-2.5 w-2.5 mr-1" /> AI
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-3">{step.messageContent}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No steps configured</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No sequences yet</p>
          <p className="text-sm mt-1">Create automated follow-up campaigns</p>
        </div>
      )}

      <Dialog open={dialogSeq !== null} onOpenChange={(o) => !o && setDialogSeq(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogSeq === "new" ? "New Sequence" : "Edit Sequence"}</DialogTitle>
          </DialogHeader>
          <SequenceForm sequence={dialogSeq !== "new" && dialogSeq !== null ? dialogSeq : undefined} onClose={() => setDialogSeq(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
