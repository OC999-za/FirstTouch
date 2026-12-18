import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import SearchInput from "@/components/common/SearchInput";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { getActivityLog } from "@/services/adminService";

// ── Type mapping for badge colors and labels ──
const TYPE_COLORS = {
    registration: "default",
    match_creation: "secondary",
    video_upload: "secondary",
    video_approval: "default",
    video_rejection: "destructive",
    transfer_requested: "secondary",
    clearance_uploaded: "secondary",
    transfer_approved: "default",
    transfer_rejected: "destructive",
};

const TYPE_LABELS = {
    registration: "Registration",
    match_creation: "Match",
    video_upload: "Upload",
    video_approval: "Approved",
    video_rejection: "Rejected",
    transfer_requested: "Transfer Requested",
    clearance_uploaded: "Clearance Uploaded",
    transfer_approved: "Transfer Approved",
    transfer_rejected: "Transfer Rejected",
};

export default function ActivityLog() {
    const [logs, setLogs] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [page, setPage] = useState(0);
    const limit = 20;

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const response = await getActivityLog({
                search,
                type: typeFilter,
                limit,
                offset: page * limit,
            });
            if (response.success) {
                setLogs(response.logs || []);
                setTotal(response.total || 0);
            } else {
                console.error("Failed to fetch logs:", response.message);
                setLogs([]);
                setTotal(0);
            }
        } catch (error) {
            console.error("Error fetching logs:", error);
            setLogs([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
        // Re-fetch when search, typeFilter, or page changes
    }, [search, typeFilter, page]);

    const totalPages = Math.ceil(total / limit);

    return (
        <AppLayout role="admin" title="Activity Log">
            <div className="space-y-6">
                {/* ── Filters ── */}
                <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap gap-3">
                        <SearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search logs..."
                            className="w-64"
                        />
                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            className="border rounded px-3 py-2 text-sm bg-background"
                        >
                            <option value="">All Types</option>
                            <option value="registration">Registration</option>
                            <option value="match_creation">Match</option>
                            <option value="video_upload">Video Upload</option>
                            <option value="video_approval">Video Approval</option>
                            <option value="video_rejection">Video Rejection</option>
                            <option value="transfer_requested">Transfer Requested</option>
                            <option value="clearance_uploaded">Clearance Uploaded</option>
                            <option value="transfer_approved">Transfer Approved</option>
                            <option value="transfer_rejected">Transfer Rejected</option>
                        </select>
                    </div>
                </section>

                {/* ── Logs Table ── */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Clock className="w-5 h-5 text-primary" />
                            <CardTitle>Activity Log</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : logs.length === 0 ? (
                            <p className="py-6 text-center text-muted-foreground">
                                No logs match your filters.
                            </p>
                        ) : (
                            <>
                                <div className="space-y-3">
                                    {logs.map((log, index) => (
                                        <div
                                            key={`${log.type}-${log.id}-${index}`}
                                            className="flex flex-col gap-3 p-4 border rounded-lg border-border bg-background md:flex-row md:items-center md:justify-between"
                                        >
                                            <div>
                                                <p className="font-medium">{log.action}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {log.user} • {new Date(log.timestamp).toLocaleString()}
                                                </p>
                                                {log.details && (
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        {log.details}
                                                    </p>
                                                )}
                                            </div>
                                            <Badge variant={TYPE_COLORS[log.type] || "secondary"}>
                                                {TYPE_LABELS[log.type] || log.type}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>

                                {/* ── Pagination ── */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-border">
                                        <span className="text-sm text-muted-foreground">
                                            Showing {page * limit + 1} –{" "}
                                            {Math.min((page + 1) * limit, total)} of {total}
                                        </span>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                                                disabled={page === 0}
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setPage((p) => p + 1)}
                                                disabled={(page + 1) * limit >= total}
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}