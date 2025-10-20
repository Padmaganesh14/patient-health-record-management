import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Calendar, FileText } from "lucide-react";

interface PatientDetailsDialogProps {
  patientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PatientDetailsDialog = ({ patientId, open, onOpenChange }: PatientDetailsDialogProps) => {
  const [patient, setPatient] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (open && patientId) {
      fetchPatientData();
    }
  }, [open, patientId]);

  const fetchPatientData = async () => {
    setLoading(true);

    const [patientData, appointmentsData, reportsData] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", patientId).single(),
      supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", patientId)
        .order("appointment_date", { ascending: false }),
      supabase
        .from("medical_reports")
        .select("*")
        .eq("patient_id", patientId)
        .order("uploaded_at", { ascending: false }),
    ]);

    if (patientData.error || appointmentsData.error || reportsData.error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load patient details",
      });
    } else {
      setPatient(patientData.data);
      setAppointments(appointmentsData.data || []);
      setReports(reportsData.data || []);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-success text-success-foreground";
      case "completed":
        return "bg-muted text-muted-foreground";
      case "cancelled":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Patient Details</DialogTitle>
          <DialogDescription>
            View complete medical history and appointments
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <>
            <div className="border rounded-lg p-4 mb-4">
              <h3 className="font-semibold text-lg mb-2">{patient?.full_name}</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Email:</span>{" "}
                  <span>{patient?.email}</span>
                </div>
                {patient?.phone && (
                  <div>
                    <span className="text-muted-foreground">Phone:</span>{" "}
                    <span>{patient?.phone}</span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Registered:</span>{" "}
                  <span>{format(new Date(patient?.created_at), "PPP")}</span>
                </div>
              </div>
            </div>

            <Tabs defaultValue="appointments" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="appointments">Appointments</TabsTrigger>
                <TabsTrigger value="reports">Medical Reports</TabsTrigger>
              </TabsList>

              <TabsContent value="appointments" className="space-y-4">
                {appointments.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No appointments found
                  </p>
                ) : (
                  appointments.map((appointment) => (
                    <div key={appointment.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-primary" />
                          <span className="font-medium">
                            {format(new Date(appointment.appointment_date), "PPP p")}
                          </span>
                        </div>
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status}
                        </Badge>
                      </div>
                      <p className="text-sm">
                        <span className="font-medium">Reason:</span> {appointment.reason}
                      </p>
                      {appointment.notes && (
                        <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                      )}
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="reports" className="space-y-4">
                {reports.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No medical reports found
                  </p>
                ) : (
                  reports.map((report) => (
                    <div
                      key={report.id}
                      className="border rounded-lg p-4 flex items-start justify-between"
                    >
                      <div className="flex gap-4">
                        <FileText className="h-5 w-5 text-accent mt-1" />
                        <div className="space-y-1">
                          <h4 className="font-medium">{report.title}</h4>
                          {report.description && (
                            <p className="text-sm text-muted-foreground">{report.description}</p>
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
                  ))
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PatientDetailsDialog;
