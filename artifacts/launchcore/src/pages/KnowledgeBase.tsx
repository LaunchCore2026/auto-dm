import { useState } from "react";
import {
  useListKnowledgeBaseItems, useCreateKnowledgeBaseItem, useUpdateKnowledgeBaseItem,
  useDeleteKnowledgeBaseItem, getListKnowledgeBaseItemsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, BookOpen, Globe, HelpCircle, FileText, PenLine } from "lucide-react";
import type { KnowledgeBaseItem } from "@workspace/api-client-react";

const SOURCE_TYPES = ["Website", "FAQ", "PDF", "Manual"];
const sourceIcons: Record<string, React.ElementType> = {
  Website: Globe,
  FAQ: HelpCircle,
  PDF: FileText,
  Manual: PenLine,
};
const sourceColors: Record<string, string> = {
  Website: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  FAQ: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  PDF: "bg-red-500/10 text-red-400 border-red-500/20",
  Manual: "bg-violet-500/10 text-violet-400 border-violet-500/20",
};

function ItemForm({ item, onClose }: { item?: KnowledgeBaseItem; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateKnowledgeBaseItem();
  const update = useUpdateKnowledgeBaseItem();

  const form = useForm({
    defaultValues: {
      title: item?.title ?? "",
      category: item?.category ?? "",
      content: item?.content ?? "",
      sourceType: item?.sourceType ?? "Manual",
      isActive: item?.isActive ?? true,
    },
  });

  const onSubmit = form.handleSubmit((data) => {
    const onSuccess = () => {
      qc.invalidateQueries({ queryKey: getListKnowledgeBaseItemsQueryKey() });
      toast({ title: item ? "Item updated" : "Item created" });
      onClose();
    };
    if (item) update.mutate({ id: item.id, data }, { onSuccess });
    else create.mutate({ data }, { onSuccess });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} placeholder="e.g. How pricing works" data-testid="input-kb-title" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem><FormLabel>Category</FormLabel><FormControl><Input {...field} placeholder="e.g. Pricing, AI Features" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="sourceType" render={({ field }) => (
            <FormItem><FormLabel>Source Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{SOURCE_TYPES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="content" render={({ field }) => (
          <FormItem><FormLabel>Content</FormLabel><FormControl>
            <Textarea {...field} placeholder="Knowledge base content the AI will use to answer questions..." rows={6} />
          </FormControl></FormItem>
        )} />
        <FormField control={form.control} name="isActive" render={({ field }) => (
          <FormItem className="flex items-center gap-2">
            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            <FormLabel className="!mt-0">Active (AI can use this)</FormLabel>
          </FormItem>
        )} />
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-save-kb-item">Save Item</Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Form>
  );
}

export default function KnowledgeBase() {
  const [dialogItem, setDialogItem] = useState<KnowledgeBaseItem | null | "new">(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: items, isLoading } = useListKnowledgeBaseItems();
  const deleteItem = useDeleteKnowledgeBaseItem();
  const updateItem = useUpdateKnowledgeBaseItem();

  const categories = Array.from(new Set(items?.map(i => i.category) ?? []));
  const filtered = categoryFilter === "all" ? items : items?.filter(i => i.category === categoryFilter);

  const handleDelete = (id: number) => {
    deleteItem.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListKnowledgeBaseItemsQueryKey() });
        toast({ title: "Item deleted" });
      },
    });
  };

  const handleToggle = (item: KnowledgeBaseItem) => {
    updateItem.mutate({ id: item.id, data: { isActive: !item.isActive } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListKnowledgeBaseItemsQueryKey() }),
    });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1">Content the AI uses to answer lead questions</p>
        </div>
        <Button onClick={() => setDialogItem("new")} data-testid="button-add-kb-item">
          <Plus className="h-4 w-4 mr-2" /> Add Item
        </Button>
      </div>

      {categories.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <Button variant={categoryFilter === "all" ? "default" : "outline"} size="sm" onClick={() => setCategoryFilter("all")}>All</Button>
          {categories.map(cat => (
            <Button key={cat} variant={categoryFilter === cat ? "default" : "outline"} size="sm" onClick={() => setCategoryFilter(cat)}>{cat}</Button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : filtered && filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(item => {
            const SourceIcon = sourceIcons[item.sourceType] ?? PenLine;
            return (
              <Card key={item.id} className={`border-border/50 ${!item.isActive ? "opacity-50" : ""}`} data-testid={`card-kb-${item.id}`}>
                <CardHeader className="pb-2 pt-4 px-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm leading-snug">{item.title}</h3>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge variant="outline" className="text-xs border-border/50 text-muted-foreground">{item.category}</Badge>
                        <Badge variant="outline" className={`text-xs border ${sourceColors[item.sourceType] ?? ""} flex items-center gap-1`}>
                          <SourceIcon className="h-3 w-3" />
                          {item.sourceType}
                        </Badge>
                        {!item.isActive && <Badge variant="outline" className="text-xs text-muted-foreground">Inactive</Badge>}
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <Switch checked={item.isActive} onCheckedChange={() => handleToggle(item)} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <p className="text-sm text-muted-foreground line-clamp-3">{item.content}</p>
                  <div className="flex gap-1 mt-3">
                    <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setDialogItem(item)} data-testid={`button-edit-kb-${item.id}`}>
                      <Pencil className="h-3 w-3 mr-1" /> Edit
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)} data-testid={`button-delete-kb-${item.id}`}>
                      <Trash2 className="h-3 w-3 mr-1" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p className="font-medium">No knowledge base items yet</p>
          <p className="text-sm mt-1">Add content the AI will use to answer questions</p>
        </div>
      )}

      <Dialog open={dialogItem !== null} onOpenChange={(o) => !o && setDialogItem(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialogItem === "new" ? "New Knowledge Base Item" : "Edit Item"}</DialogTitle>
          </DialogHeader>
          <ItemForm item={dialogItem !== "new" && dialogItem !== null ? dialogItem : undefined} onClose={() => setDialogItem(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
