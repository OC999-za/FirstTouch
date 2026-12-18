import { Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Reusable activity feed card used across Coach, Recruiter, and Admin dashboards.
 * items: Array<{ title: string; description: string }>
 */
export default function ActivityFeed({
  title = "Recent Activity",
  items = [],
  icon: Icon = Activity,
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-primary" />
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="p-4 border rounded-lg border-border bg-background"
          >
            <p className="font-medium">{item.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
