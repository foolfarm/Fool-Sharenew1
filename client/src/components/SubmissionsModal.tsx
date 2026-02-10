import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import type { DocumentField, FieldSubmission } from "@shared/schema";

interface SubmissionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string | null;
  documentTitle: string;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </div>
  );
}

function getFieldTypeColor(type: string): string {
  const colors: Record<string, string> = {
    text: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    email: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    date: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
    signature: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    checkbox: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    textarea: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  };
  return colors[type] || "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
}

export function SubmissionsModal({
  open,
  onOpenChange,
  documentId,
  documentTitle,
}: SubmissionsModalProps) {
  const { data: submissions, isLoading: isLoadingSubmissions } = useQuery<FieldSubmission[]>({
    queryKey: ["/api/documents", documentId, "submissions"],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${documentId}/submissions`);
      if (!res.ok) throw new Error("Failed to fetch submissions");
      return res.json();
    },
    enabled: !!documentId && open,
  });

  const { data: fields, isLoading: isLoadingFields } = useQuery<DocumentField[]>({
    queryKey: ["/api/documents", documentId, "fields"],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${documentId}/fields`);
      if (!res.ok) throw new Error("Failed to fetch fields");
      return res.json();
    },
    enabled: !!documentId && open,
  });

  const isLoading = isLoadingSubmissions || isLoadingFields;

  const getFieldLabel = (fieldId: string): { label: string; type: string } | null => {
    if (!fields) return null;
    const field = fields.find(f => f.id === fieldId);
    return field ? { label: field.label, type: field.type } : null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogDescription className="sr-only">
          View submissions for {documentTitle}
        </DialogDescription>
        <DialogHeader>
          <DialogTitle data-testid="text-submissions-title">
            Submissions: {documentTitle}
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <LoadingSkeleton />
        ) : !submissions || submissions.length === 0 ? (
          <div className="flex items-center justify-center p-8 border rounded-lg bg-muted/20">
            <p className="text-sm text-muted-foreground" data-testid="text-no-submissions">
              Nessuna compilazione
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-4">
              {submissions.map((submission) => {
                let submissionData: Record<string, any> = {};
                try {
                  submissionData = JSON.parse(submission.data);
                } catch {
                  submissionData = {};
                }

                return (
                  <Card key={submission.id} className="p-4" data-testid={`card-submission-${submission.id}`}>
                    <div className="space-y-3">
                      {(submission.submitterName || submission.submitterEmail) && (
                        <div>
                          <p className="text-sm font-medium" data-testid={`text-submitter-${submission.id}`}>
                            {submission.submitterName || submission.submitterEmail}
                          </p>
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground" data-testid={`text-submission-date-${submission.id}`}>
                        {submission.submittedAt ? format(new Date(submission.submittedAt), "PPp") : ""}
                      </p>

                      <div className="space-y-2">
                        {Object.entries(submissionData).map(([fieldId, value]) => {
                          const fieldInfo = getFieldLabel(fieldId);
                          if (!fieldInfo) return null;

                          return (
                            <div key={fieldId} className="text-sm">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm" data-testid={`text-field-label-${fieldId}`}>
                                  {fieldInfo.label}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${getFieldTypeColor(fieldInfo.type)}`}
                                  data-testid={`badge-field-type-${fieldId}`}
                                >
                                  {fieldInfo.type}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground break-words" data-testid={`text-field-value-${fieldId}`}>
                                {typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
