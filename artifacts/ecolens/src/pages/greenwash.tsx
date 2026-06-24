import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { CheckCircle, AlertTriangle, AlertOctagon, Loader2 } from "lucide-react";

interface GeminiResponse {
  verdict: "Genuine" | "Partially True" | "Greenwashing";
  reasons: string[];
  summary: string;
}

export default function Greenwash() {
  const [claim, setClaim] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeminiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  const handleAnalyze = async () => {
    if (!claim.trim()) return;

    if (!apiKey) {
      setError("Add your VITE_GEMINI_API_KEY to analyze claims.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const prompt = `You are a sustainability fact-checker. A brand has made this sustainability claim: "${claim}". Analyze it for greenwashing. Respond in this exact JSON format only, no markdown, no code blocks:
{
  "verdict": "Genuine" | "Partially True" | "Greenwashing",
  "reasons": ["reason 1", "reason 2", "reason 3"],
  "summary": "one sentence summary"
}`;

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      });

      if (!res.ok) {
        throw new Error("Failed to fetch analysis.");
      }

      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!text) {
        throw new Error("Invalid response format.");
      }

      // Try to parse JSON from the response text
      const cleanText = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleanText) as GeminiResponse;
      
      setResult(parsed);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while analyzing the claim.");
    } finally {
      setLoading(false);
    }
  };

  const getVerdictStyles = (verdict: string) => {
    switch (verdict) {
      case "Genuine":
        return { border: "border-[#1B4332]", text: "text-[#D8F3DC]", icon: <CheckCircle className="w-8 h-8 text-[#D8F3DC]" /> };
      case "Partially True":
        return { border: "border-[#F4A261]", text: "text-[#F4A261]", icon: <AlertTriangle className="w-8 h-8 text-[#F4A261]" /> };
      case "Greenwashing":
        return { border: "border-[#FF5252]", text: "text-[#FF5252]", icon: <AlertOctagon className="w-8 h-8 text-[#FF5252]" /> };
      default:
        return { border: "border-border", text: "text-foreground", icon: null };
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground mb-1">Greenwash Detector</h2>
        <p className="text-muted-foreground">Paste a brand's sustainability claim to fact-check it.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="bg-card border-card-border">
          <CardContent className="pt-6 space-y-4">
            <Textarea 
              placeholder='e.g., "Our plastic bottles are 100% eco-friendly" or "We plant one tree for every product sold"'
              className="min-h-[120px] bg-input border-border resize-none"
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
            />
            
            {!apiKey && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-md">
                Add your VITE_GEMINI_API_KEY to analyze claims.
              </div>
            )}
            
            <Button 
              className="w-full h-12 text-lg hover-elevate" 
              onClick={handleAnalyze}
              disabled={!claim.trim() || loading}
              data-testid="btn-analyze"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : "Analyze Claim"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {error && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg">
            {error}
          </div>
        </motion.div>
      )}

      {result && (
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}>
          <Card className={`bg-card border-2 ${getVerdictStyles(result.verdict).border}`}>
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
              {getVerdictStyles(result.verdict).icon}
              <div>
                <CardTitle className={`text-2xl ${getVerdictStyles(result.verdict).text}`}>
                  {result.verdict}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">{result.summary}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mt-4 space-y-2">
                <h4 className="font-medium text-sm text-foreground/80">Key findings:</h4>
                <ul className="space-y-2">
                  {result.reasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <span className="text-primary mt-0.5">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
