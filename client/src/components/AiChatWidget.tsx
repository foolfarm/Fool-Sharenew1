import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";
import { MessageCircle, X, Send, Bot, User, Sparkles, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const WELCOME_MESSAGE: Message = {
  role: "assistant",
  content:
    "Ciao! Sono il tuo assistente AI. Posso aiutarti a trovare informazioni nei tuoi documenti caricati. Chiedimi qualsiasi cosa!",
};

function formatMessage(text: string) {
  const lines = text.split("\n");
  const elements: JSX.Element[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc pl-4 space-y-0.5">
          {listItems.map((item, j) => (
            <li key={j}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  function renderInline(str: string) {
    const parts = str.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      return <span key={idx}>{part}</span>;
    });
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("- ") || line.startsWith("• ")) {
      listItems.push(line.slice(2));
    } else {
      flushList();
      if (line.length > 0) {
        const isNumbered = /^\d+\.\s/.test(line);
        elements.push(
          <p key={`p-${i}`} className={isNumbered ? "font-medium" : ""}>
            {renderInline(line)}
          </p>
        );
      }
    }
  }
  flushList();
  return <div className="space-y-1.5">{elements}</div>;
}

export function AiChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [hasExtracted, setHasExtracted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hasExtracted) return;
    let cancelled = false;
    async function extractAll() {
      try {
        setIsExtracting(true);
        await apiRequest("POST", "/api/ai/extract-all");
      } catch {
      } finally {
        if (!cancelled) {
          setIsExtracting(false);
          setHasExtracted(true);
        }
      }
    }
    extractAll();
    return () => {
      cancelled = true;
    };
  }, [hasExtracted]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;

    const userMessage: Message = { role: "user", content: trimmed };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputValue("");
    setIsLoading(true);

    try {
      const res = await apiRequest("POST", "/api/ai/chat", {
        message: trimmed,
        history: updatedMessages.filter((m) => m !== WELCOME_MESSAGE),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response || data.message || "Nessuna risposta ricevuta." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Si è verificato un errore. Riprova più tardi." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {isOpen && (
        <div
          style={{ position: "fixed", bottom: "5rem", right: "1.5rem", zIndex: 9999 }}
          data-testid="panel-ai-chat"
        >
          <Card className="flex flex-col w-[400px] h-[500px] shadow-lg">
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b">
              <div className="flex items-center gap-2">
                <Avatar className="w-6 h-6">
                  <AvatarFallback className="bg-primary/15 text-primary text-[10px] font-bold">AI</AvatarFallback>
                </Avatar>
                <span className="text-sm font-semibold">Assistente AI</span>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setIsOpen(false)}
                data-testid="button-close-chat"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <ScrollArea className="flex-1 px-4 py-3">
              <div className="flex flex-col gap-3">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-2 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {msg.role === "assistant" ? (
                        <Avatar className="w-7 h-7">
                          <AvatarFallback className="bg-primary/15 text-primary text-xs">AI</AvatarFallback>
                        </Avatar>
                      ) : (
                        <User className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div
                      className={`rounded-md px-3 py-2 text-sm max-w-[80%] ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                      data-testid={`message-${msg.role}-${i}`}
                    >
                      {msg.role === "assistant" ? formatMessage(msg.content) : msg.content}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-start gap-2">
                    <Avatar className="w-7 h-7 shrink-0">
                      <AvatarFallback className="bg-primary/15 text-primary text-xs">AI</AvatarFallback>
                    </Avatar>
                    <div className="bg-muted rounded-md px-3 py-2 text-sm flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-muted-foreground">Sto pensando...</span>
                    </div>
                  </div>
                )}

                {isExtracting && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Indicizzazione documenti in corso...</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            <div className="flex items-center gap-2 px-4 py-3 border-t">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Scrivi un messaggio..."
                disabled={isLoading}
                className="flex-1"
                data-testid="input-chat-message"
              />
              <Button
                size="icon"
                variant="default"
                onClick={handleSend}
                disabled={isLoading || !inputValue.trim()}
                data-testid="button-send-message"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div style={{ position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 9999 }}>
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-full w-14 h-14 bg-primary text-primary-foreground shadow-lg hover-elevate active-elevate-2"
          data-testid="button-open-chat"
        >
          {isOpen ? <X className="w-7 h-7" /> : (
            <Avatar className="w-8 h-8 border-0">
              <AvatarFallback className="bg-transparent text-primary-foreground text-sm font-bold">AI</AvatarFallback>
            </Avatar>
          )}
        </button>
      </div>
    </>
  );
}
