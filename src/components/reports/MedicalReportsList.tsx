import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface MedicalReportsListProps {
  userId: string;
  userRole: "patient" | "doctor";
}

const MedicalReportsList = ({ userId, userRole }: MedicalReportsListProps) => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchReports();

    const channel = supabase
      .channel("reports-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "medical_reports",
        },
        () => {
          fetchReports();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, userRole]);

  const fetchReports = async () => {
    let query = supabase
      .from("medical_reports")
      .select(`
        *,
        patient:profiles!medical_reports_patient_id_fkey(full_name, email)
      `)
      .order("uploaded_at", { ascending: false });

    if (userRole === "patient") {
      query = query.eq("patient_id", userId);
    }

    const { data, error } = await query;

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load medical reports",
      });
    } else {
      setReports(data || []);
    }
    setLoading(false);
  };

  const downloadReport = async (fileUrl: string, fileName: string) => {
    const { data, error } = await supabase.storage
      .from("medical-reports")
      .download(fileUrl);

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to download report",
      });
      return;
    }

    const url = window.URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  if (loading) {
    return <div>Loading reports...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Medical Reports</CardTitle>
      </CardHeader>
      <CardContent>
        {reports.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No medical reports found</p>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <div
                key={report.id}
                className="border rounded-lg p-4 flex items-start justify-between hover:shadow-md transition-shadow"
              >
                <div className="flex gap-4">
                  <div className="mt-1">
                    <FileText className="h-5 w-5 text-accent" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-medium">{report.title}</h4>
                    {report.description && (
                      <p className="text-sm text-muted-foreground">{report.description}</p>
                    )}
                    {userRole === "doctor" && (
                      <p className="text-sm">
                        <span className="font-medium">Patient:</span> {report.patient?.full_name}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Uploaded {format(new Date(report.uploaded_at), "PPP")}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadReport(report.file_url, report.file_name)}
                >
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MedicalReportsList;
