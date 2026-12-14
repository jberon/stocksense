import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  TrendingUp,
  Scale,
  BarChart3,
  Search,
  Briefcase,
  ArrowLeft,
  RotateCcw,
  Wallet,
  Activity,
  Plus,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { MarketOverview } from "@/components/MarketOverview";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DraggableWidget } from "@/components/DraggableWidget";
import { useDraggableWidgets } from "@/hooks/use-draggable-widgets";
import type { StockPosition, InvestorProfile } from "@shared/schema";
import { enrichPositions, getConcentrationThreshold, SEC_DISCLAIMER } from "@/lib/portfolio-utils";
import type { EnrichedPosition } from "@/lib/portfolio-utils";

import { PortfolioSummary } from "@/components/dashboard/PortfolioSummary";
import { NeedsAttention } from "@/components/dashboard/NeedsAttention";
import { PositionsTable } from "@/components/dashboard/PositionsTable";
import { DeleteConfirmDialog } from "@/components/dashboard/DeleteConfirmDialog";
import { EditPositionDialog } from "@/components/dashboard/EditPositionDialog";
import { AddPositionDialog } from "@/components/dashboard/AddPositionDialog";
import { CsvImportDialog } from "@/components/dashboard/CsvImportDialog";
import { PortfolioPerformanceChart } from "@/components/dashboard/PortfolioPerformanceChart";
import { AllocationChart } from "@/components/dashboard/AllocationChart";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { RebalanceSuggestions } from "@/components/dashboard/RebalanceSuggestions";
import { MarketMovers } from "@/components/dashboard/MarketMovers";

export default function Dashboard() {
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Dashboard | StockSense AI";
  }, []);

  const [deleteTarget, setDeleteTarget] = useState<EnrichedPosition | null>(null);
  const [editTarget, setEditTarget] = useState<EnrichedPosition | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const { order, dragState, handleDragStart, handleDragOver, handleDragEnd, resetOrder } = useDraggableWidgets();

  const { data: positions = [], isLoading } = useQuery<StockPosition[]>({
    queryKey: ["/api/portfolio"],
    refetchInterval: 30000,
  });

  const { data: investorProfile } = useQuery<InvestorProfile>({
    queryKey: ["/api/investor-profile"],
  });

  const removePositionMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/portfolio/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({ title: "Position Removed", description: "The position has been removed from your portfolio" });
      setDeleteTarget(null);
    },
    onError: () => {
      toast({ title: "Failed to remove position", description: "Please try again", variant: "destructive" });
    },
  });

  const totalValue = positions.reduce((sum, p) => sum + p.shares * p.currentPrice, 0);
  const totalCostBasis = positions.reduce((sum, p) => sum + p.shares * p.purchasePrice, 0);
  const totalGain = totalValue - totalCostBasis;
  const totalGainPercent = totalCostBasis > 0 ? ((totalValue - totalCostBasis) / totalCostBasis) * 100 : 0;

  const concentrationThreshold = getConcentrationThreshold(investorProfile?.riskTolerance);

  const enriched = enrichPositions(positions, totalValue);
  const sorted = [...enriched].sort((a, b) => a.gainPercent - b.gainPercent);
  const losers = sorted.filter((p) => p.gainPercent < 0);
  const concentrated = enriched.filter((p) => p.allocation > concentrationThreshold);
  const taxLossHarvest = enriched.filter((p) => p.gainPercent < -10 && p.holdingDays > 30);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-analysis">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground" data-testid="logo-icon">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" data-testid="text-app-title">StockSense AI</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Portfolio Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/research">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-research">
                <Search className="h-4 w-4 mr-1" />
                Research
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-research-mobile">
                <Search className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/compare">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-compare">
                <Scale className="h-4 w-4 mr-1" />
                Compare
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-compare-mobile">
                <Scale className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="button-analysis">
                <BarChart3 className="h-4 w-4 mr-1" />
                AI Analysis
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" data-testid="button-analysis-mobile">
                <BarChart3 className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/budget">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-budget">
                <Wallet className="h-4 w-4 mr-1" />
                Budget
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Budget">
                <Wallet className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/intelligence">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-intelligence">
                <Activity className="h-4 w-4 mr-1" />
                Intel
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Market Intelligence" data-testid="link-intelligence-mobile">
                <Activity className="h-4 w-4" />
              </Button>
            </Link>
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <ErrorBoundary level="page">
          {isLoading ? (
            <DashboardSkeleton />
          ) : positions.length === 0 ? (
            <EmptyDashboard onAddOpen={() => setAddOpen(true)} onCsvOpen={() => setCsvOpen(true)} />
          ) : (
            <div className="space-y-6">
              <PortfolioSummary
                totalValue={totalValue}
                totalCostBasis={totalCostBasis}
                totalGain={totalGain}
                totalGainPercent={totalGainPercent}
                positionCount={positions.length}
              />

              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <ErrorBoundary>
                    {(losers.length > 0 || concentrated.length > 0 || taxLossHarvest.length > 0) && (
                      <NeedsAttention losers={losers} concentrated={concentrated} taxLossHarvest={taxLossHarvest} />
                    )}
                  </ErrorBoundary>
                  <ErrorBoundary>
                    <PositionsTable
                      positions={sorted}
                      onRemove={setDeleteTarget}
                      onEdit={setEditTarget}
                      onAddOpen={() => setAddOpen(true)}
                      onCsvOpen={() => setCsvOpen(true)}
                      concentrationThreshold={concentrationThreshold}
                    />
                  </ErrorBoundary>
                </div>
                <div className="space-y-6">
                  {order.rightColumn.map((widgetId) => {
                    const widgetMap: Record<string, ReactNode> = {
                      performance: <ErrorBoundary><PortfolioPerformanceChart /></ErrorBoundary>,
                      allocation: <ErrorBoundary><AllocationChart positions={enriched} /></ErrorBoundary>,
                      quickActions: <QuickActions />,
                    };
                    return (
                      <DraggableWidget
                        key={widgetId}
                        id={widgetId}
                        zone="rightColumn"
                        isDragging={dragState.draggedId === widgetId}
                        isOver={dragState.overId === widgetId && dragState.draggedId !== widgetId}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDragEnd={handleDragEnd}
                      >
                        {widgetMap[widgetId]}
                      </DraggableWidget>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground">Market & Insights</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetOrder}
                  className="text-xs text-muted-foreground h-7"
                  data-testid="button-reset-layout"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset Layout
                </Button>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {order.bottomRow.map((widgetId) => {
                  const widgetMap: Record<string, ReactNode> = {
                    marketMovers: <ErrorBoundary><MarketMovers /></ErrorBoundary>,
                    rebalancing: <ErrorBoundary><RebalanceSuggestions /></ErrorBoundary>,
                    marketOverview: <ErrorBoundary><MarketOverview /></ErrorBoundary>,
                  };
                  return (
                    <DraggableWidget
                      key={widgetId}
                      id={widgetId}
                      zone="bottomRow"
                      isDragging={dragState.draggedId === widgetId}
                      isOver={dragState.overId === widgetId && dragState.draggedId !== widgetId}
                      onDragStart={handleDragStart}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                    >
                      {widgetMap[widgetId]}
                    </DraggableWidget>
                  );
                })}
              </div>
            </div>
          )}
        </ErrorBoundary>
      </main>

      <DeleteConfirmDialog
        position={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && removePositionMutation.mutate(deleteTarget.id)}
        isPending={removePositionMutation.isPending}
      />

      <EditPositionDialog
        position={editTarget}
        onClose={() => setEditTarget(null)}
      />

      <AddPositionDialog
        open={addOpen}
        onOpenChange={setAddOpen}
      />

      <CsvImportDialog
        open={csvOpen}
        onOpenChange={setCsvOpen}
      />

      <footer className="border-t border-border py-6 mt-12 safe-bottom">
        <div className="container mx-auto px-4 text-center text-xs text-muted-foreground max-w-3xl">
          <p data-testid="text-disclaimer">{SEC_DISCLAIMER}</p>
        </div>
      </footer>
    </div>
  );
}

function EmptyDashboard({ onAddOpen, onCsvOpen }: { onAddOpen: () => void; onCsvOpen: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <Briefcase className="h-16 w-16 text-muted-foreground mb-6" />
      <h2 className="text-2xl font-bold mb-2">Welcome to StockSense AI</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        Start by adding your stock positions to track your portfolio performance,
        get AI-powered analysis, and compare your holdings.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={onAddOpen} data-testid="button-add-first-position">
          <Plus className="h-4 w-4 mr-2" />
          Add your first position
        </Button>
        <Button variant="outline" onClick={onCsvOpen} data-testid="button-import-first-csv">
          <Upload className="h-4 w-4 mr-2" />
          Import from CSV
        </Button>
        <Link href="/research">
          <Button variant="outline" data-testid="button-start-research">
            <Search className="h-4 w-4 mr-2" />
            Research Stocks
          </Button>
        </Link>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-32 mb-2" />
              <Skeleton className="h-4 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="pt-6">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-52 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
