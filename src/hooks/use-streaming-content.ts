import { useState, useCallback } from "react";

interface StreamedContent {
  hook: string;
  caption: string;
  hashtags: string[];
  impactScore: number;
  script: string;
  isComplete: boolean;
}

interface UseStreamingContentProps {
  onDelta?: (text: string) => void;
  onComplete?: (content: StreamedContent) => void;
  onError?: (error: string) => void;
}

export function useStreamingContent({
  onDelta,
  onComplete,
  onError,
}: UseStreamingContentProps = {}) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [parsedContent, setParsedContent] = useState<StreamedContent | null>(null);

  const parseStreamedContent = useCallback((text: string): Partial<StreamedContent> => {
    const result: Partial<StreamedContent> = {};
    
    // Extract HOOK
    const hookMatch = text.match(/HOOK:\s*(.+?)(?=\n\n|CAPTION:|$)/is);
    if (hookMatch) {
      result.hook = hookMatch[1].trim();
    }
    
    // Extract CAPTION
    const captionMatch = text.match(/CAPTION:\s*(.+?)(?=\n\nHASHTAGS:|HASHTAGS:|$)/is);
    if (captionMatch) {
      result.caption = captionMatch[1].trim();
    }
    
    // Extract HASHTAGS
    const hashtagsMatch = text.match(/HASHTAGS:\s*(.+?)(?=\n\nIMPACT:|IMPACT:|$)/is);
    if (hashtagsMatch) {
      const tagsStr = hashtagsMatch[1].trim();
      result.hashtags = tagsStr
        .split(/[,\s]+/)
        .map(t => t.replace(/^#/, '').trim())
        .filter(t => t.length > 0);
    }
    
    // Extract IMPACT score
    const impactMatch = text.match(/IMPACT:\s*(\d+)/i);
    if (impactMatch) {
      result.impactScore = parseInt(impactMatch[1], 10);
    }
    
    // Extract SCRIPT
    const scriptMatch = text.match(/SCRIPT:\s*(.+?)$/is);
    if (scriptMatch) {
      result.script = scriptMatch[1].trim();
    }
    
    return result;
  }, []);

  const streamContent = useCallback(async (
    prompt: string,
    contentType: string,
    brandTone?: string,
    brainContext?: any
  ) => {
    setIsStreaming(true);
    setStreamedText("");
    setParsedContent(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stream-content-generator`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ prompt, contentType, brandTone, brainContext }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed: ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let textBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        // Process SSE lines
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setStreamedText(fullText);
              onDelta?.(content);

              // Parse as we go
              const partialContent = parseStreamedContent(fullText);
              setParsedContent(prev => ({
                hook: partialContent.hook || prev?.hook || "",
                caption: partialContent.caption || prev?.caption || "",
                hashtags: partialContent.hashtags || prev?.hashtags || [],
                impactScore: partialContent.impactScore || prev?.impactScore || 0,
                script: partialContent.script || prev?.script || "",
                isComplete: false,
              }));
            }
          } catch {
            // Incomplete JSON, continue
          }
        }
      }

      // Final parse
      const finalContent = parseStreamedContent(fullText);
      const completeContent: StreamedContent = {
        hook: finalContent.hook || "Your attention-grabbing hook",
        caption: finalContent.caption || "Your engaging caption",
        hashtags: finalContent.hashtags || ["RealEstate", "DreamHome"],
        impactScore: finalContent.impactScore || 85,
        script: finalContent.script || "",
        isComplete: true,
      };
      
      setParsedContent(completeContent);
      onComplete?.(completeContent);

    } catch (error) {
      const message = error instanceof Error ? error.message : "Streaming failed";
      onError?.(message);
      console.error("Streaming error:", error);
    } finally {
      setIsStreaming(false);
    }
  }, [onDelta, onComplete, onError, parseStreamedContent]);

  const reset = useCallback(() => {
    setStreamedText("");
    setParsedContent(null);
  }, []);

  return {
    streamContent,
    isStreaming,
    streamedText,
    parsedContent,
    reset,
  };
}
