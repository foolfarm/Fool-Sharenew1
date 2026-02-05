import { Link, Code } from "lucide-react";
import { SiX, SiFacebook } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

interface ShareDropdownProps {
  shareId: string;
  documentTitle: string;
  children: React.ReactNode;
}

export function ShareDropdown({
  shareId,
  documentTitle,
  children,
}: ShareDropdownProps) {
  const { toast } = useToast();

  const handleCopyLink = () => {
    const url = `${window.location.origin}/d/${shareId}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copiato" });
  };

  const handleCopyEmbed = () => {
    const url = `${window.location.origin}/d/${shareId}/embed`;
    const embedCode = `<iframe src="${url}" width="100%" height="600" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(embedCode);
    toast({ title: "Codice embed copiato" });
  };

  const handleTwitterShare = () => {
    const url = `${window.location.origin}/d/${shareId}`;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(documentTitle)}`;
    window.open(twitterUrl, "_blank");
  };

  const handleFacebookShare = () => {
    const url = `${window.location.origin}/d/${shareId}`;
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(facebookUrl, "_blank");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleCopyLink} data-testid="menu-item-copy-link">
          <Link className="w-4 h-4" />
          <span>Copy link</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleCopyEmbed}
          data-testid="menu-item-copy-embed"
        >
          <Code className="w-4 h-4" />
          <span>Embed</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleTwitterShare}
          data-testid="menu-item-twitter"
        >
          <SiX className="w-4 h-4" />
          <span>Twitter</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleFacebookShare}
          data-testid="menu-item-facebook"
        >
          <SiFacebook className="w-4 h-4" />
          <span>Facebook</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
