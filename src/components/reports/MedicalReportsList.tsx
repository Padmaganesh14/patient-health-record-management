import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface MedicalReport {
  _id: string;
  patientId: { fullName: string; email: string };
  title: string;
  description?: string;
  fileUrl: string;
  fileName: string;
  uploadedAt: string;
}

interface MedicalReportsListProps {
  userId: string;
  userRole: "patient" | "doctor";
}

const MedicalReportsList = ({ userId, userRole }: MedicalReportsListProps) => {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReports = useCallback(async () => {
    try {
      const data = await api.reports.list();
      setReports(data || []);
    } catch (error) {
      console.error("Failed to fetch reports:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load medical reports",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const downloadReport = async (fileUrl: string, fileName: string) => {
    // If we have a direct URL, just open it or use fetch to download
    window.open(fileUrl, '_blank');
  };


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
                key={report._id}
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
                        <span className="font-medium">Patient:</span> {report.patientId?.fullName}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Uploaded {format(new Date(report.uploadedAt), "PPP")}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadReport(report.fileUrl, report.fileName)}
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
