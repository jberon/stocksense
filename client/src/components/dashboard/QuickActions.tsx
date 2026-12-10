import { Link } from "wouter";
import { ArrowRight, BarChart3, Scale, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function QuickActions() {
  return (
    <Card data-testid="card-quick-actions">
      <CardHeader>
        <CardTitle className="text-base">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Link href="/">
          <Button variant="outline" className="w-full justify-between" data-testid="action-analysis">
            <span className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Run AI Portfolio Analysis
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/compare">
          <Button variant="outline" className="w-full justify-between" data-testid="action-compare">
            <span className="flex items-center gap-2">
              <Scale className="h-4 w-4" />
              Compare Positions
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/research">
          <Button variant="outline" className="w-full justify-between" data-testid="action-research">
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              Research a Stock
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
