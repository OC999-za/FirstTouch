// frontend/src/pages/recruiter/Reports.jsx
import AppLayout from "@/components/layout/AppLayout";
import { Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatCard from "@/components/common/StatCard";
import { useEffect, useState } from "react";
import RecruiterActivityChart from "@/components/common/Charts/RecruiterActivityChart";
import { 
    getReportMetrics, 
    getShortlistedByPosition, 
    getTalentDiscovery,
    exportShortlistedByPosition,
    exportTalentDiscovery,
    exportRecruiterFullReport,
} from "@/services/recruiterService";
import ShortlistedByPositionChart from "@/components/common/Charts/ShortlistedByPositionChart";
import RecruiterPlayerChart from "@/components/common/Charts/RecruiterPlayerChart";
import {
  Users,
  ClipboardList,
  MessageSquare,
  Star,
  Award,
  UserCheck,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

export default function Reports() {
  const toast = useToast();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shortlistedByPos, setShortlistedByPos] = useState(null);
  const [talentDiscovery, setTalentDiscovery] = useState(null);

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
      }

      const position = await getShortlistedByPosition();
      if (position.success) {
        setShortlistedByPos(position.data);
        console.log("Shortlisted by position:", position.data);
      }

      const talent = await getTalentDiscovery();
      if (talent.success) {
        setTalentDiscovery(talent.data);
        console.log("Talent discovery:", talent.data);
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
      <AppLayout role="recruiter" title="Reports">
        <p>Loading reports...</p>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="recruiter" title="Reports">
      <div className="space-y-6">
        {/* ── Stat Cards ── */}
        <section>
          <h3 className="text-lg font-semibold mb-3">Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              title="Profiles Viewed"
              value={reports?.profilesViewed || 0}
              note="Unique player profiles"
              icon={Users}
            />
            <StatCard
              title="Shortlisted Players"
              value={reports?.shortlistedPlayers || 0}
              note="Players saved"
              icon={ClipboardList}
            />
            <StatCard
              title="Coaches Contacted"
              value={reports?.coachesContacted || 0}
              note="Unique coaches contacted"
              icon={MessageSquare}
            />
          </div>
        </section>

        {/* ── Shortlisted by Position ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Shortlisted by Position</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const blob = await exportShortlistedByPosition();
                  downloadFile(blob, 'shortlisted_by_position.csv');
                } catch (error) {
                  console.error('Export failed:', error);
                  toast.error('Failed to export shortlisted by position.');
                }
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              title="Total"
              value={shortlistedByPos?.total || 0}
              note="All positions"
              icon={Users}
            />
            <StatCard
              title="Strikers"
              value={shortlistedByPos?.groups?.Strikers || 0}
              note="Forward"
              icon={Award}
            />
            <StatCard
              title="Midfielders"
              value={shortlistedByPos?.groups?.Midfielders || 0}
              note="Midfield"
              icon={UserCheck}
            />
            <StatCard
              title="Defenders"
              value={shortlistedByPos?.groups?.Defenders || 0}
              note="Defence"
              icon={ClipboardList}
            />
            <StatCard
              title="Goalkeepers"
              value={shortlistedByPos?.groups?.Goalkeepers || 0}
              note="Keeper"
              icon={Star}
            />
          </div>
        </section>

        {/* ── Talent Discovery ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Talent Discovery</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                try {
                  const blob = await exportTalentDiscovery();
                  downloadFile(blob, 'talent_discovery.csv');
                } catch (error) {
                  console.error('Export failed:', error);
                  toast.error('Failed to export talent discovery.');
                }
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Players Found"
              value={talentDiscovery?.playersFound || 0}
              note="Distinct players viewed"
              icon={Users}
            />
            <StatCard
              title="Rating ≥ 80"
              value={talentDiscovery?.rating80Plus || 0}
              note="High rated"
              icon={Award}
            />
            <StatCard
              title="Match Score ≥ 85%"
              value={talentDiscovery?.matchScore85Plus || 0}
              note="Top performers"
              icon={Star}
            />
            <StatCard
              title="Shortlisted"
              value={talentDiscovery?.shortlisted || 0}
              note="Saved to shortlist"
              icon={ClipboardList}
            />
          </div>
        </section>

        {/* ── Charts ── */}
        <section className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Shortlisted by Position</CardTitle>
            </CardHeader>
            <CardContent>
              <ShortlistedByPositionChart data={shortlistedByPos?.groups || {}} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Monthly Profile Views</CardTitle>
            </CardHeader>
            <CardContent>
              <RecruiterPlayerChart data={reports?.monthlyProfileViews || []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Overall Recruiting Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <RecruiterActivityChart
                data={[
                  { name: "Profiles Viewed", value: reports?.profilesViewed || 0 },
                  { name: "Shortlisted", value: reports?.shortlistedPlayers || 0 },
                  { name: "Coaches Contacted", value: reports?.coachesContacted || 0 },
                ]}
              />
            </CardContent>
          </Card>
        </section>

        {/* ── Export Full Report ── */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle>Export Full Report</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    const blob = await exportRecruiterFullReport();
                    downloadFile(blob, 'recruiter_full_report.csv');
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
      </div>
    </AppLayout>
  );
}