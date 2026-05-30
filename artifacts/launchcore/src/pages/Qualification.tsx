import { useState } from "react";
import {
  useListQualificationQuestions, useCreateQualificationQuestion, useUpdateQualificationQuestion,
  useDeleteQualificationQuestion, getListQualificationQuestionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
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
import { Plus, Pencil, Trash2, SlidersHorizontal, GripVertical } from "lucide-react";
import type { QualificationQuestion } from "@workspace/api-client-react";

const FIELD_TYPES = ["text","select","number","boolean"];
const fieldTypeColor: Record<string, string> = {
  text: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  select: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  number: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  boolean: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

function QuestionForm({ question, onClose }: { question?: QualificationQuestion; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateQualificationQuestion();
  const update = useUpdateQualificationQuestion();

  const form = useForm({
    defaultValues: {
      question: question?.question ?? "",
      fieldType: question?.fieldType ?? "text",
      fieldKey: question?.fieldKey ?? "",
      options: question?.options ?? "",
      isRequired: question?.isRequired ?? true,
      order: question?.order ?? 0,
      isActive: question?.isActive ?? true,
    },
  });

  const fieldType = form.watch("fieldType");

  const onSubmit = form.handleSubmit((data) => {
    const payload = { ...data, options: data.options || null };
    const onSuccess = () => {
      qc.invalidateQueries({ queryKey: getListQualificationQuestionsQueryKey() });
      toast({ title: question ? "Question updated" : "Question created" });
      onClose();
    };
    if (question) update.mutate({ id: question.id, data: payload }, { onSuccess });
    else create.mutate({ data: payload }, { onSuccess });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField control={form.control} name="question" render={({ field }) => (
          <FormItem><FormLabel>Question Text</FormLabel><FormControl><Input {...field} placeholder="e.g. What is your monthly budget?" data-testid="input-question-text" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="fieldType" render={({ field }) => (
            <FormItem><FormLabel>Field Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{FIELD_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="fieldKey" render={({ field }) => (
            <FormItem><FormLabel>Field Key</FormLabel><FormControl><Input {...field} placeholder="e.g. budget" /></FormControl></FormItem>
          )} />
        </div>
        {fieldType === "select" && (
          <FormField control={form.control} name="options" render={({ field }) => (
            <FormItem><FormLabel>Options (comma-separated)</FormLabel><FormControl><Input {...field} value={field.value ?? ""} placeholder="Option A,Option B,Option C" /></FormControl></FormItem>
          )} />
        )}
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="order" render={({ field }) => (
            <FormItem><FormLabel>Display Order</FormLabel><FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} /></FormControl></FormItem>
          )} />
        </div>
        <div className="flex gap-6">
          <FormField control={form.control} name="isRequired" render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
              <FormLabel className="!mt-0">Required</FormLabel>
            </FormItem>
          )} />
          <FormField control={form.control} name="isActive" render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
              <FormLabel className="!mt-0">Active</FormLabel>
            </FormItem>
          )} />
        </div>
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-save-question">Save Question</Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Qualification() {
  const [dialogQ, setDialogQ] = useState<QualificationQuestion | null | "new">(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: questions, isLoading } = useListQualificationQuestions();
  const deleteQ = useDeleteQualificationQuestion();
  const updateQ = useUpdateQualificationQuestion();

  const handleDelete = (id: number) => {
    deleteQ.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListQualificationQuestionsQueryKey() });
        toast({ title: "Question deleted" });
      },
    });
  };

  const handleToggle = (q: QualificationQuestion) => {
    updateQ.mutate({ id: q.id, data: { isActive: !q.isActive } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListQualificationQuestionsQueryKey() }),
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Qualification Builder</h1>
          <p className="text-muted-foreground mt-1">Define questions the AI uses to qualify leads</p>
        </div>
        <Button onClick={() => setDialogQ("new")} data-testid="button-add-question">
          <Plus className="h-4 w-4 mr-2" /> Add Question
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : questions && questions.length > 0 ? (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <Card key={q.id} className={`border-border/50 ${!q.isActive ? "opacity-50" : ""}`} data-testid={`card-question-${q.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="text-muted-foreground/30 flex-shrink-0">
                    <GripVertical className="h-5 w-5" />
                  </div>
                  <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
                    {q.order || i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm">{q.question}</p>
                      <Badge variant="outline" className={`text-xs border ${fieldTypeColor[q.fieldType] ?? ""}`}>{q.fieldType}</Badge>
                      {q.isRequired && <Badge variant="outline" className="text-xs border-border/50 text-muted-foreground">Required</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">Key: <code className="bg-muted px-1 rounded">{q.fieldKey}</code></p>
                    {q.options && <p className="text-xs text-muted-foreground">Options: {q.options}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Switch checked={q.isActive} onCheckedChange={() => handleToggle(q)} />
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDialogQ(q)} data-testid={`button-edit-question-${q.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(q.id)} data-testid={`button-delete-question-${q.id}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <SlidersHorizontal className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No qualification questions yet</p>
          <p className="text-sm mt-1">Add questions the AI will ask to qualify leads</p>
        </div>
      )}

      <Dialog open={dialogQ !== null} onOpenChange={(o) => !o && setDialogQ(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialogQ === "new" ? "New Question" : "Edit Question"}</DialogTitle>
          </DialogHeader>
          <QuestionForm question={dialogQ !== "new" && dialogQ !== null ? dialogQ : undefined} onClose={() => setDialogQ(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
