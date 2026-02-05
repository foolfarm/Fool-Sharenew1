import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileText, Eye, Download, MoreVertical, Copy, Trash2, ExternalLink, Pencil } from "lucide-react";
import type { Document } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { it } from "date-fns/locale";

interface DocumentCardProps {
  document: Document;
  onCopyLink: (shareId: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, currentTitle: string) => void;
  onView: (shareId: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function DocumentCard({ document, onCopyLink, onDelete, onRename, onView }: DocumentCardProps) {
  const shareUrl = `${window.location.origin}/d/${document.shareId}`;

  return (
    <Card className="hover-elevate group">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="font-medium truncate" data-testid={`text-document-title-${document.id}`}>
                  {document.title}
                </h3>
                <p className="text-sm text-muted-foreground truncate">
                  {document.originalFilename}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="flex-shrink-0" data-testid={`button-document-menu-${document.id}`}>
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onView(document.shareId)} data-testid={`menu-item-view-${document.id}`}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Visualizza
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onCopyLink(document.shareId)} data-testid={`menu-item-copy-${document.id}`}>
                    <Copy className="w-4 h-4 mr-2" />
                    Copia Link
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onRename(document.id, document.title)} data-testid={`menu-item-rename-${document.id}`}>
                    <Pencil className="w-4 h-4 mr-2" />
                    Rinomina
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onDelete(document.id)} 
                    className="text-destructive focus:text-destructive"
                    data-testid={`menu-item-delete-${document.id}`}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Elimina
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <Badge variant="secondary" className="gap-1">
                <Eye className="w-3 h-3" />
                {document.viewCount}
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <Download className="w-3 h-3" />
                {document.downloadCount}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatFileSize(document.fileSize)}
              </span>
              {document.createdAt && (
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(document.createdAt), { addSuffix: true, locale: it })}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
