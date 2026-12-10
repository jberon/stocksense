import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Wallet,
  Plus,
  Trash2,
  Pencil,
  DollarSign,
  TrendingDown,
  PiggyBank,
  CalendarDays,
  Search,
  BarChart3,
  Scale,
  TrendingUp,
  Briefcase,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import type { BudgetEntry } from "@shared/schema";

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

const EXPENSE_CATEGORIES = [
  "housing", "utilities", "groceries", "transportation", "subscriptions",
  "entertainment", "dining", "insurance", "healthcare", "savings",
  "investments", "debt", "education", "clothing", "personal", "other",
];

const INCOME_CATEGORIES = ["salary", "freelance", "investments", "rental", "side-hustle", "other"];

function toMonthly(amount: number, frequency: string): number {
  switch (frequency) {
    case "weekly": return amount * 4.33;
    case "biweekly": return amount * 2.17;
    case "yearly": return amount / 12;
    default: return amount;
  }
}

function formatCurrency(val: number): string {
  return val.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatCurrencyExact(val: number): string {
  return val.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function frequencyLabel(f: string): string {
  switch (f) {
    case "weekly": return "/wk";
    case "biweekly": return "/2wk";
    case "monthly": return "/mo";
    case "yearly": return "/yr";
    default: return "";
  }
}

interface BudgetSummary {
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyAvailable: number;
  yearlyIncome: number;
  yearlyExpenses: number;
  yearlyAvailable: number;
  categoryTotals: Record<string, number>;
  portfolioValue: number;
  portfolioCostBasis: number;
}

interface EntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editEntry?: BudgetEntry | null;
  defaultType: "income" | "expense";
}

function EntryDialog({ open, onOpenChange, editEntry, defaultType }: EntryDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">(defaultType);
  const [category, setCategory] = useState("");
  const [frequency, setFrequency] = useState("monthly");

  useEffect(() => {
    if (editEntry) {
      setName(editEntry.name);
      setAmount(editEntry.amount.toString());
      setType(editEntry.type as "income" | "expense");
      setCategory(editEntry.category);
      setFrequency(editEntry.frequency);
    } else {
      setName("");
      setAmount("");
      setType(defaultType);
      setCategory("");
      setFrequency("monthly");
    }
  }, [editEntry, defaultType, open]);

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/budget", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget"] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget/summary"] });
      toast({ title: "Entry added" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Failed to add entry", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("PATCH", `/api/budget/${editEntry!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget"] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget/summary"] });
      toast({ title: "Entry updated" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Failed to update entry", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amount);
    if (!name.trim() || isNaN(parsed) || parsed <= 0 || !category) return;
    const data = { name: name.trim(), amount: parsed, type, category, frequency };
    if (editEntry) {
      updateMutation.mutate(data);
    } else {
      addMutation.mutate(data);
    }
  };

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const isPending = addMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editEntry ? "Edit Entry" : "Add Entry"}</DialogTitle>
          <DialogDescription>
            {editEntry ? "Update this budget entry." : "Add a new income or expense entry."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => { setType(v as "income" | "expense"); setCategory(""); }}>
                <SelectTrigger data-testid="select-entry-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger data-testid="select-entry-frequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Biweekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input
              data-testid="input-entry-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === "income" ? "e.g. Monthly Salary" : "e.g. Rent"}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Amount ($)</Label>
            <Input
              data-testid="input-entry-amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger data-testid="select-entry-category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || !name.trim() || !amount || !category} data-testid="button-save-entry">
              {isPending ? "Saving..." : editEntry ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SummaryCards({ summary, isLoading }: { summary?: BudgetSummary; isLoading: boolean }) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
        ))}
      </div>
    );
  }

  const cards = [
    { label: "Monthly Income", value: summary.monthlyIncome, icon: DollarSign, color: "text-green-600 dark:text-green-400" },
    { label: "Monthly Expenses", value: summary.monthlyExpenses, icon: TrendingDown, color: "text-red-500 dark:text-red-400" },
    { label: "Monthly Available", value: summary.monthlyAvailable, icon: PiggyBank, color: summary.monthlyAvailable >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400" },
    { label: "Yearly Available", value: summary.yearlyAvailable, icon: CalendarDays, color: summary.yearlyAvailable >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => (
        <Card key={c.label} data-testid={`card-${c.label.toLowerCase().replace(/\s/g, "-")}`}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <c.icon className={`h-4 w-4 ${c.color}`} />
              <span className="text-xs text-muted-foreground">{c.label}</span>
            </div>
            <p className={`text-xl font-bold ${c.color}`} data-testid={`value-${c.label.toLowerCase().replace(/\s/g, "-")}`}>
              {formatCurrency(c.value)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ExpenseChart({ summary }: { summary?: BudgetSummary }) {
  const chartData = useMemo(() => {
    if (!summary?.categoryTotals) return [];
    return Object.entries(summary.categoryTotals)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round(value * 100) / 100,
      }));
  }, [summary]);

  if (chartData.length === 0) {
    return (
      <Card data-testid="card-expense-chart">
        <CardHeader>
          <CardTitle className="text-base">Expense Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Add expenses to see a breakdown chart.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="card-expense-chart">
      <CardHeader>
        <CardTitle className="text-base">Monthly Expense Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {chartData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrencyExact(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function EntriesSection({
  title,
  entries,
  type,
  onAdd,
  onEdit,
  onDelete,
}: {
  title: string;
  entries: BudgetEntry[];
  type: "income" | "expense";
  onAdd: () => void;
  onEdit: (entry: BudgetEntry) => void;
  onDelete: (id: number) => void;
}) {
  const filtered = entries.filter((e) => e.type === type);

  const grouped = useMemo(() => {
    const groups: Record<string, BudgetEntry[]> = {};
    for (const e of filtered) {
      if (!groups[e.category]) groups[e.category] = [];
      groups[e.category].push(e);
    }
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return (
    <Card data-testid={`card-${type}-entries`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <Button size="sm" onClick={onAdd} data-testid={`button-add-${type}`}>
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No {type} entries yet. Click "Add" to get started.
          </p>
        ) : (
          <div className="space-y-4">
            {grouped.map(([category, items]) => (
              <div key={category}>
                <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                  {category}
                </h4>
                <div className="space-y-1">
                  {items.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50 group"
                      data-testid={`entry-${type}-${entry.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium truncate block">{entry.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatCurrencyExact(entry.amount)}{frequencyLabel(entry.frequency)}
                          {entry.frequency !== "monthly" && (
                            <span className="ml-1 text-muted-foreground/70">
                              ({formatCurrency(toMonthly(entry.amount, entry.frequency))}/mo)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onEdit(entry)}
                          aria-label={`Edit ${entry.name}`}
                          data-testid={`button-edit-${entry.id}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => onDelete(entry.id)}
                          aria-label={`Delete ${entry.name}`}
                          data-testid={`button-delete-${entry.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PortfolioCard({ summary }: { summary?: BudgetSummary }) {
  if (!summary || summary.portfolioValue === 0) return null;

  const monthlyInvestmentBudget = summary.categoryTotals["investments"] || 0;

  return (
    <Card data-testid="card-portfolio-allocation">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Briefcase className="h-4 w-4" />
          Investment Allocation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Portfolio Value</span>
          <span className="font-medium">{formatCurrency(summary.portfolioValue)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Cost Basis</span>
          <span className="font-medium">{formatCurrency(summary.portfolioCostBasis)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Unrealized Gain</span>
          <span className={`font-medium ${summary.portfolioValue - summary.portfolioCostBasis >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
            {formatCurrency(summary.portfolioValue - summary.portfolioCostBasis)}
          </span>
        </div>
        {monthlyInvestmentBudget > 0 && (
          <>
            <div className="border-t pt-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Monthly Investment Budget</span>
                <span className="font-medium text-primary">{formatCurrency(monthlyInvestmentBudget)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-muted-foreground">Yearly Investment Budget</span>
                <span className="font-medium text-primary">{formatCurrency(monthlyInvestmentBudget * 12)}</span>
              </div>
            </div>
            {summary.monthlyIncome > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">% of Income to Investments</span>
                <Badge variant="outline">
                  {((monthlyInvestmentBudget / summary.monthlyIncome) * 100).toFixed(1)}%
                </Badge>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function Budget() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<BudgetEntry | null>(null);
  const [dialogType, setDialogType] = useState<"income" | "expense">("expense");

  useEffect(() => {
    document.title = "Budget | Josh's Tech Investments Hub";
  }, []);

  const { data: entries = [], isLoading: entriesLoading } = useQuery<BudgetEntry[]>({
    queryKey: ["/api/budget"],
  });

  const { data: summary, isLoading: summaryLoading } = useQuery<BudgetSummary>({
    queryKey: ["/api/budget/summary"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/budget/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/budget"] });
      queryClient.invalidateQueries({ queryKey: ["/api/budget/summary"] });
      toast({ title: "Entry removed" });
    },
    onError: () => {
      toast({ title: "Failed to remove entry", variant: "destructive" });
    },
  });

  const handleAdd = (type: "income" | "expense") => {
    setEditEntry(null);
    setDialogType(type);
    setDialogOpen(true);
  };

  const handleEdit = (entry: BudgetEntry) => {
    setEditEntry(entry);
    setDialogType(entry.type as "income" | "expense");
    setDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-bold hidden sm:block">Budget</h1>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-analysis">
                <TrendingUp className="h-4 w-4 mr-1" />
                Analysis
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Analysis">
                <TrendingUp className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-dashboard">
                <BarChart3 className="h-4 w-4 mr-1" />
                Dashboard
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Dashboard">
                <BarChart3 className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/research">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-research">
                <Search className="h-4 w-4 mr-1" />
                Research
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Research">
                <Search className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/compare">
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" data-testid="link-compare">
                <Scale className="h-4 w-4 mr-1" />
                Compare
              </Button>
              <Button variant="outline" size="icon" className="sm:hidden" aria-label="Compare">
                <Scale className="h-4 w-4" />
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

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <ErrorBoundary level="section">
          <SummaryCards summary={summary} isLoading={summaryLoading} />
        </ErrorBoundary>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <ErrorBoundary level="section">
              <EntriesSection
                title="Income"
                entries={entries}
                type="income"
                onAdd={() => handleAdd("income")}
                onEdit={handleEdit}
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            </ErrorBoundary>

            <ErrorBoundary level="section">
              <EntriesSection
                title="Expenses"
                entries={entries}
                type="expense"
                onAdd={() => handleAdd("expense")}
                onEdit={handleEdit}
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            </ErrorBoundary>
          </div>

          <div className="space-y-6">
            <ErrorBoundary level="section">
              <ExpenseChart summary={summary} />
            </ErrorBoundary>

            <ErrorBoundary level="section">
              <PortfolioCard summary={summary} />
            </ErrorBoundary>
          </div>
        </div>
      </main>

      <EntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editEntry={editEntry}
        defaultType={dialogType}
      />
    </div>
  );
}
