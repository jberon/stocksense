import { useState } from "react";
import { User, Settings, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { InvestorProfile } from "@shared/schema";

export function InvestorProfileCard({
  profile,
  onSave,
  isSaving,
}: {
  profile: InvestorProfile;
  onSave: (p: InvestorProfile) => void;
  isSaving: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(profile);

  const labels = {
    riskTolerance: { conservative: "Conservative", moderate: "Moderate", aggressive: "Aggressive" },
    investmentHorizon: { short: "Short (1-2y)", medium: "Medium (3-7y)", long: "Long (8+y)" },
    goals: { income: "Income", growth: "Growth", preservation: "Preservation", balanced: "Balanced" },
  };

  if (!editing) {
    return (
      <Card data-testid="investor-profile-card">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Investor Profile</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setLocal(profile); setEditing(true); }} data-testid="button-edit-profile">
              <Settings className="h-3 w-3 mr-1" />
              Edit
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Risk</p>
              <Badge variant="secondary" className="text-xs mt-0.5">{labels.riskTolerance[profile.riskTolerance as keyof typeof labels.riskTolerance]}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Horizon</p>
              <Badge variant="secondary" className="text-xs mt-0.5">{labels.investmentHorizon[profile.investmentHorizon as keyof typeof labels.investmentHorizon]}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Age</p>
              <Badge variant="secondary" className="text-xs mt-0.5">{profile.ageBracket} years old</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tax Bracket</p>
              <Badge variant="secondary" className="text-xs mt-0.5">{profile.taxBracket}%</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Goals</p>
              <Badge variant="secondary" className="text-xs mt-0.5">{labels.goals[profile.goals as keyof typeof labels.goals]}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="investor-profile-edit">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <User className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">Edit Investor Profile</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Risk Tolerance</label>
            <Select value={local.riskTolerance} onValueChange={(v) => setLocal({ ...local, riskTolerance: v as any })}>
              <SelectTrigger data-testid="select-risk"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="conservative">Conservative</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="aggressive">Aggressive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Time Horizon</label>
            <Select value={local.investmentHorizon} onValueChange={(v) => setLocal({ ...local, investmentHorizon: v as any })}>
              <SelectTrigger data-testid="select-horizon"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="short">Short (1-2y)</SelectItem>
                <SelectItem value="medium">Medium (3-7y)</SelectItem>
                <SelectItem value="long">Long (8+y)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Age</label>
            <Input
              type="number"
              min={18}
              max={100}
              value={local.ageBracket}
              onChange={(e) => setLocal({ ...local, ageBracket: e.target.value })}
              data-testid="input-age"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Tax Bracket</label>
            <Select value={local.taxBracket} onValueChange={(v) => setLocal({ ...local, taxBracket: v as any })}>
              <SelectTrigger data-testid="select-tax"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10%</SelectItem>
                <SelectItem value="12">12%</SelectItem>
                <SelectItem value="22">22%</SelectItem>
                <SelectItem value="24">24%</SelectItem>
                <SelectItem value="32">32%</SelectItem>
                <SelectItem value="35">35%</SelectItem>
                <SelectItem value="37">37%</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Goals</label>
            <Select value={local.goals} onValueChange={(v) => setLocal({ ...local, goals: v as any })}>
              <SelectTrigger data-testid="select-goals"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="growth">Growth</SelectItem>
                <SelectItem value="preservation">Preservation</SelectItem>
                <SelectItem value="balanced">Balanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)} data-testid="button-cancel-profile">Cancel</Button>
          <Button size="sm" disabled={isSaving} onClick={() => { onSave(local); setEditing(false); }} data-testid="button-save-profile">
            {isSaving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
            Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
