// frontend/src/pages/admin/Reports.jsx
import AppLayout from "@/components/layout/AppLayout";
import { adminReports } from "@/data/mockReports";
import { Download, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
///
import StatCard from "@/components/common/StatCard";
import ActivityFeed from "@/components/common/ActivityFeed";
import { adminActivity } from "@/data/mockAdmin"; // platformHealth removed – we use real health
import {
  Users,
  UserCheck,
  ClipboardList,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { 
    getReportMetrics, 
    getPlatformActivity, 
    getTransferActivity,
    exportPlatformActivity,
    exportTransferActivity,
    exportFullReport,
} from "@/services/adminService";
import { getHealthStatus } from "@/services/healthService";
import RoleDistributionChart from "@/components/common/Charts/RoleDistributionChart";
import MonthlyRegistrationsChart from "@/components/common/Charts/MonthlyRegistrationsChart";
import RegistrationStatusChart from "@/components/common/Charts/RegistrationStatusChart";
import { useToast } from "@/context/ToastContext";

export default function Reports() {
  const toast = useToast();
  const [reports, setReports] = useState({});
  const [loading, setLoading] = useState(true);
  const [platformActivity, setPlatformActivity] = useState(null);
  const [transferActivity, setTransferActivity] = useState(null);
  const [healthStatus, setHealthStatus] = useState({
    userAccounts: "Stable",
    registrations: "Stable",
    reports: "Stable",
    messaging: "Stable",
  });

  // ── Helper to download CSV/Blob files ──
  const downloadFile = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  async function loadReports() {
    try {
      const response = await getReportMetrics();
      console.log(response.data);
      if (response.success) {
        setReports(response.data);
        console.log("Reports object:", response.data);
      }

      // ── Fetch health status ──
      try {
        const health = await getHealthStatus();
        setHealthStatus(health);
      } catch (healthError) {
        console.error("Failed to fetch health status:", healthError);
      }

      // ── Fetch platform activity ──
      const platform = await getPlatformActivity();
      if (platform.success) {
        setPlatformActivity(platform.data);
        console.log("Platform activity:", platform.data);
      }

      // ── Fetch transfer activity ──
      const transfer = await getTransferActivity();
      if (transfer.success) {
        setTransferActivity(transfer.data);
        console.log("Transfer activity:", transfer.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  if (loading) {
    return (
      <AppLayout role="admin" title="Reports">
        <p>Loading reports...</p>
      </AppLayout>
    );
  }

  console.log("Current reports state:", reports);

  return (
    <AppLayout role="admin" title="Reports">
      <div className="space-y-6">

        {/* ── Core Stats ── */}
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Users"
            value={reports?.activeAccounts || 0}
            note="+14 this month"
            icon={Users}
          />
          <StatCard
            title="Pending Registrations"
            value={reports?.pendingRegistrations || 0}
            note="Need admin review"
            icon={UserCheck}
          />
          <StatCard
            title="Monthly User Growth"
            value={`${reports?.monthlyGrowth ?? 0}%`}
            note="Across all roles"
            icon={ClipboardList}
          />
          <StatCard
            title="Shortlisted Players Today"
            value={reports?.shortlistedPlayersToday || 0}
            note="Require attention"
            icon={AlertCircle}
          />
        </section>

        {/* ── Platform Activity ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Platform Activity</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const blob = await exportPlatformActivity();
                  downloadFile(blob, 'platform_activity.csv');
                } catch (error) {
                  console.error('Export failed:', error);
                  toast.error('Failed to export platform activity.');
                }
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
            <StatCard
              title="Teams"
              value={platformActivity?.teams || 0}
              note="Registered teams"
              icon={Users}
            />
            <StatCard
              title="Matches"
              value={platformActivity?.matches || 0}
              note="Recorded matches"
              icon={ClipboardList}
            />
            <StatCard
              title="Videos Uploaded"
              value={platformActivity?.videosUploaded || 0}
              note="Total uploads"
              icon={FileText}
            />
            <StatCard
              title="Approved"
              value={platformActivity?.videosApproved || 0}
              note="Approved videos"
              icon={FileText}
            />
            <StatCard
              title="Rejected"
              value={platformActivity?.videosRejected || 0}
              note="Rejected videos"
              icon={FileText}
            />
          </div>
        </section>

        {/* ── Transfer Activity ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Transfer Activity</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const blob = await exportTransferActivity();
                  downloadFile(blob, 'transfer_activity.csv');
                } catch (error) {
                  console.error('Export failed:', error);
                  toast.error('Failed to export transfer activity.');
                }
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard
              title="Total Transfers"
              value={transferActivity?.totalTransfers || 0}
              note="All time"
              icon={ClipboardList}
            />
            <StatCard
              title="Approved"
              value={transferActivity?.approved || 0}
              note="Cleared transfers"
              icon={Users}
            />
            <StatCard
              title="Rejected"
              value={transferActivity?.rejected || 0}
              note="Rejected transfers"
              icon={AlertCircle}
            />
            <StatCard
              title="Success Rate"
              value={`${transferActivity?.successRate ?? 0}%`}
              note="Approved / Completed"
              icon={FileText}
            />
          </div>
        </section>

       

        {/* ── Charts ── */}
        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>User Role Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <RoleDistributionChart data={reports.usersByRole || []} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>User Registrations by Month</CardTitle>
            </CardHeader>
            <CardContent>
              <MonthlyRegistrationsChart data={reports.monthlyRegistrations || []} />
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Registration Status</CardTitle>
            </CardHeader>
            <CardContent>
              <RegistrationStatusChart data={reports.registrationStatus || []} />
            </CardContent>
          </Card>
          {/* ── Full Report Export ── */}
          <Card>
            <CardHeader>
              <CardTitle>Export Full Report</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    const blob = await exportFullReport();
                    downloadFile(blob, 'full_report.csv');
                  } catch (error) {
                    console.error('Export failed:', error);
                    toast.error('Failed to export full report.');
                  }
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Download Full Report (CSV)
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* ── Existing Mock Report Cards ── */}
       
      </div>
    </AppLayout>
  );
}