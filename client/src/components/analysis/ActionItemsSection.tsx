import { ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PortfolioInsights } from "./types";

export function ActionItemsSection({ insights }: { insights: PortfolioInsights }) {
  if ((insights.actionItems || []).length === 0) return null;

  return (
    <Card data-testid="action-items">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          <CardTitle>Recommended Actions</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {insights.actionItems.map((item, i) => (
            <li key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30" data-testid={`action-item-${i}`}>
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed">{item}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
