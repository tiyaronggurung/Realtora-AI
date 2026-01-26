import { motion } from "framer-motion";
import { Loader2, CheckCircle, XCircle, Clock, Sparkles, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type PostingStatus = "idle" | "posting" | "success" | "error" | "scheduled";

interface PostingInProgressProps {
  statusMessage: string;
}

export function PostingInProgress({ statusMessage }: PostingInProgressProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto"
    >
      <Card className="border-2 border-accent/50">
        <CardContent className="p-8 text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-accent/10"
          >
            <Loader2 className="w-10 h-10 text-accent" />
          </motion.div>

          <h2 className="text-2xl font-bold text-foreground mb-2">
            Publishing Your Content
          </h2>

          <p className="text-muted-foreground mb-6">
            {statusMessage || "Connecting to platforms..."}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

interface PostingResultScreenProps {
  status: "success" | "scheduled" | "error";
  statusMessage: string;
  onCreateAnother: () => void;
  onTryAgain: () => void;
}

export function PostingResultScreen({
  status,
  statusMessage,
  onCreateAnother,
  onTryAgain,
}: PostingResultScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto"
    >
      <Card
        className={`border-2 ${
          status === "error" ? "border-destructive/50" : "border-success/50"
        }`}
      >
        <CardContent className="p-8 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className={`w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center ${
              status === "error" ? "bg-destructive/10" : "bg-success/10"
            }`}
          >
            {status === "error" ? (
              <XCircle className="w-10 h-10 text-destructive" />
            ) : status === "scheduled" ? (
              <Clock className="w-10 h-10 text-success" />
            ) : (
              <CheckCircle className="w-10 h-10 text-success" />
            )}
          </motion.div>

          <h2 className="text-2xl font-bold text-foreground mb-2">
            {status === "error"
              ? "Something Went Wrong"
              : status === "scheduled"
              ? "Content Scheduled!"
              : "Content Posted!"}
          </h2>

          <p className="text-muted-foreground mb-6">{statusMessage}</p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={onCreateAnother}>
              <Sparkles className="w-4 h-4 mr-2" />
              Create Another
            </Button>
            {status === "error" && (
              <Button variant="outline" onClick={onTryAgain}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
