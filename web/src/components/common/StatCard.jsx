import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function StatCard({ title, value, note, icon: Icon, iconColor = "text-primary" }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>

        {Icon && <Icon className={`w-5 h-5 ${iconColor}`} />}
      </CardHeader>

      <CardContent>
        <div className="text-3xl font-bold text-card-foreground">{value}</div>

        {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
}
