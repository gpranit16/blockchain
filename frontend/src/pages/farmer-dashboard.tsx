import { useMemo, useState } from "react";
import { Upload, Sparkles, BadgeCheck } from "lucide-react";
import { analyzeActivity } from "../lib/api";
import type { AnalyzeResponse, ActivityRecord } from "../lib/types";
import { formatCredits, shortenAddress } from "../lib/utils";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";

interface FarmerDashboardProps {
  connectedAddress: string;
  activities: ActivityRecord[];
  busy: boolean;
  isOwner: boolean;
  onRegisterActivity: (description: string) => Promise<{ txHash: string; activityId?: number }>;
  onVerifyActivity: (activityId: number, creditsToMint: number) => Promise<{ txHash: string }>;
}

async function toBase64(file: File): Promise<string> {
  const reader = new FileReader();

  return await new Promise((resolve, reject) => {
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to read image file"));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error("Could not process selected image"));
    reader.readAsDataURL(file);
  });
}

export function FarmerDashboard({
  connectedAddress,
  activities,
  busy,
  isOwner,
  onRegisterActivity,
  onVerifyActivity,
}: Readonly<FarmerDashboardProps>) {
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [lastRegisteredId, setLastRegisteredId] = useState<number | null>(null);

  const myActivities = useMemo(
    () =>
      activities
        .filter((activity) =>
          connectedAddress
            ? activity.user.toLowerCase() === connectedAddress.toLowerCase()
            : false
        )
        .sort((a, b) => b.id - a.id),
    [activities, connectedAddress]
  );

  const creditsEarned = myActivities.filter((item) => item.verified).reduce((sum, item) => sum + item.credits, 0);

  const handleAnalyze = async () => {
    if (!description.trim()) {
      setStatus("Please enter activity description.");
      return;
    }
    if (!file) {
      setStatus("Please upload an image for AI verification.");
      return;
    }

    try {
      setPending(true);
      setStatus("Running AI analysis...");
      const imageBase64 = await toBase64(file);
      const result = await analyzeActivity({
        description,
        imageBase64,
      });
      setAnalysis(result);
      setStatus("Analysis completed. Review and register on-chain.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Analysis failed");
    } finally {
      setPending(false);
    }
  };

  const handleRegister = async () => {
    if (!description.trim()) {
      setStatus("Description is required");
      return;
    }

    try {
      setPending(true);
      setStatus("Submitting registerActivity transaction...");
      const { activityId, txHash } = await onRegisterActivity(description);
      if (activityId) {
        setLastRegisteredId(activityId);
      }
      setStatus(`Activity registered. Tx: ${txHash}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setPending(false);
    }
  };

  const handleOwnerVerify = async () => {
    if (!isOwner || !lastRegisteredId) return;

    const credits = analysis?.suggestedCredits ?? 50;

    try {
      setPending(true);
      setStatus(`Verifying activity #${lastRegisteredId} with ${credits} credits...`);
      await onVerifyActivity(lastRegisteredId, credits);
      setStatus(`Activity #${lastRegisteredId} verified and credits minted.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Verification failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-emerald-300" /> Farmer Activity Submission
          </CardTitle>
          <CardDescription>
            Submit real sustainability work, run AI checks, and register verified impact on Sepolia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="activity-description" className="text-sm text-zinc-400">
              Activity Description
            </label>
            <Textarea
              id="activity-description"
              placeholder="Example: Planted 10 trees across 2 acres of farmland..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="activity-image" className="text-sm text-zinc-400">
              Evidence Image
            </label>
            <Input
              id="activity-image"
              type="file"
              accept="image/*"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => void handleAnalyze()} disabled={pending || busy}>
              <Sparkles className="h-4 w-4" /> Analyze with AI
            </Button>
            <Button onClick={() => void handleRegister()} disabled={pending || busy || !connectedAddress}>
              Register on Blockchain
            </Button>
            <Button
              variant="secondary"
              onClick={() => void handleOwnerVerify()}
              disabled={pending || busy || !isOwner || !lastRegisteredId}
            >
              <BadgeCheck className="h-4 w-4" /> Verify Last Activity (Owner)
            </Button>
          </div>

          {analysis ? (
            <Card className="border-cyan-300/20 bg-cyan-400/10">
              <CardContent className="space-y-2">
                <Badge variant={analysis.isValid ? "default" : "muted"}>
                  {analysis.isValid ? "AI Suggested: Valid" : "AI Suggested: Needs Review"}
                </Badge>
                <p className="text-sm text-zinc-100">Caption: {analysis.caption}</p>
                <p className="text-sm text-zinc-200">
                  Suggested Credits: <span className="font-semibold text-emerald-200">{analysis.suggestedCredits}</span>
                </p>
                <p className="text-sm text-zinc-200">Confidence: {(analysis.confidence * 100).toFixed(1)}%</p>
              </CardContent>
            </Card>
          ) : null}

          {status ? <p className="rounded-xl bg-zinc-900/70 px-3 py-2 text-sm text-zinc-200">{status}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Farmer Summary</CardTitle>
          <CardDescription>
            Wallet: {connectedAddress ? shortenAddress(connectedAddress) : "Connect wallet"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3">
            <p className="text-sm text-zinc-300">Credits Earned</p>
            <p className="text-2xl font-semibold text-emerald-200">{formatCredits(creditsEarned)} CC</p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-zinc-200">Activity History</h4>
            <div className="max-h-[400px] space-y-2 overflow-auto pr-2">
              {myActivities.length === 0 ? (
                <p className="text-sm text-zinc-500">No activities submitted from this wallet yet.</p>
              ) : (
                myActivities.map((activity) => (
                  <div key={activity.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-zinc-100">#{activity.id} · {activity.description}</p>
                      <Badge variant={activity.verified ? "default" : "muted"}>
                        {activity.verified ? "Verified" : "Pending"}
                      </Badge>
                    </div>
                    {activity.verified ? (
                      <p className="mt-2 text-xs text-emerald-200">Minted: {formatCredits(activity.credits)} credits</p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
