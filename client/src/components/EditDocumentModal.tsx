import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Upload } from "lucide-react";
import type { Document } from "@shared/schema";

const updateDocumentSchema = z.object({
  originalFilename: z.string().min(1, "Filename is required"),
  isPublic: z.boolean(),
  allowDownload: z.boolean(),
  allowIndexing: z.boolean(),
  allowCopying: z.boolean(),
  allowEmbedding: z.enum(["any", "none"]),
});

export type UpdateDocumentData = z.infer<typeof updateDocumentSchema>;

interface EditDocumentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: Document | null;
  onSave: (data: UpdateDocumentData) => void;
  onDelete: () => void;
  isPending?: boolean;
}

export function EditDocumentModal({
  open,
  onOpenChange,
  document,
  onSave,
  onDelete,
  isPending = false,
}: EditDocumentModalProps) {
  const { toast } = useToast();

  const form = useForm<UpdateDocumentData>({
    resolver: zodResolver(updateDocumentSchema),
    defaultValues: {
      originalFilename: "",
      isPublic: true,
      allowDownload: true,
      allowIndexing: true,
      allowCopying: true,
      allowEmbedding: "any",
    },
  });

  // Initialize form with document values when document changes
  useEffect(() => {
    if (document && open) {
      // Remove file extension from filename
      const filenameWithoutExt = document.originalFilename.replace(/\.[^.]+$/, "");
      
      form.reset({
        originalFilename: filenameWithoutExt,
        isPublic: document.isPublic,
        allowDownload: document.allowDownload,
        allowIndexing: document.allowIndexing,
        allowCopying: document.allowCopying,
        allowEmbedding: document.allowEmbedding as "any" | "none",
      });
    }
  }, [document, open, form]);

  const handleSubmit = (data: UpdateDocumentData) => {
    onSave(data);
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this document?")) {
      onDelete();
    }
  };

  const handleReplace = () => {
    toast({ title: "Coming soon" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogDescription className="sr-only">
          Edit document settings
        </DialogDescription>
        <DialogHeader>
          <DialogTitle>Edit Document</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Filename Field */}
            <FormField
              control={form.control}
              name="originalFilename"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Filename</FormLabel>
                  <div className="flex items-center gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Document name"
                        data-testid="input-filename"
                      />
                    </FormControl>
                    <span className="text-sm text-muted-foreground">.pdf</span>
                  </div>
                </FormItem>
              )}
            />

            {/* Visibility Field */}
            <FormField
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visibility</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value ? "public" : "private"}
                      onValueChange={(value) =>
                        field.onChange(value === "public")
                      }
                    >
                      <SelectTrigger data-testid="select-visibility">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public</SelectItem>
                        <SelectItem value="private">Private</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Allow Download Toggle */}
            <FormField
              control={form.control}
              name="allowDownload"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Allow downloading</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-download"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Allow Indexing Toggle */}
            <FormField
              control={form.control}
              name="allowIndexing"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">
                      Allow indexing by search engines
                    </FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-indexing"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Allow Copying Toggle */}
            <FormField
              control={form.control}
              name="allowCopying"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Allow copying text</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-copying"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Allow Embedding Field */}
            <FormField
              control={form.control}
              name="allowEmbedding"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allow embedding</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger data-testid="select-allow-embedding">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any</SelectItem>
                        <SelectItem value="none">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Footer Buttons */}
            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between sm:space-x-2 pt-6">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
                data-testid="button-delete-document"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>

              <div className="flex gap-2 sm:flex-row flex-col-reverse">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReplace}
                  disabled={isPending}
                  data-testid="button-replace-document"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Replace
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  disabled={isPending}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  data-testid="button-save-document"
                >
                  {isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
