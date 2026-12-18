import { useNavigate } from "react-router-dom";
import { ClipboardList, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PendingTasksWidget({
  title = "Pending Tasks",
  items = [],
  icon: Icon = ClipboardList,
  emptyMessage = "No pending tasks, you're all caught up!",
}) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-primary" />
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              // Items with a `path` open the page where the task gets done
              onClick={item.path ? () => navigate(item.path) : undefined}
              className={`p-4 border rounded-lg border-border bg-background ${
                item.path ? "cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/30" : ""
              }`}
            >
              <p className="flex items-center justify-between gap-2 font-medium">
                {item.title}
                {item.path && <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.description}
              </p>
              {item.createdAt && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Outstanding since {new Date(item.createdAt).toLocaleDateString()}
                </p>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
