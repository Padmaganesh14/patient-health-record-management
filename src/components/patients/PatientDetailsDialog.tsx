import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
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

  const fetchPatientData = useCallback(async () => {
    setLoading(true);
    try {
      const [patientData, appointmentsData, reportsData] = await Promise.all([
        api.auth.getPatientById(patientId),
        api.appointments.listByPatientId(patientId),
        api.reports.listByPatientId(patientId),
      ]);

      setPatient(patientData);
      setAppointments(appointmentsData || []);
      setReports(reportsData || []);
    } catch (error) {
      console.error("Failed to fetch patient data:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load patient details",
      });

    } finally {
      setLoading(false);
    }
  }, [patientId, toast]);


  useEffect(() => {
    if (open && patientId) {
      fetchPatientData();
    }
  }, [open, patientId, fetchPatientData]);

  const downloadReport = async (fileUrl: string, fileName: string) => {
    window.open(fileUrl, '_blank');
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
              <h3 className="font-semibold text-lg mb-2">{patient?.fullName}</h3>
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
                  <span>{patient?.createdAt ? format(new Date(patient.createdAt), "PPP") : "N/A"}</span>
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
                    <div key={appointment._id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-primary" />
                          <span className="font-medium">
                            {format(new Date(appointment.appointmentDate), "PPP p")}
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
                      key={report._id}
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
