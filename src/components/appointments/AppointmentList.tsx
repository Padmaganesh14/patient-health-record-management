import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface AppointmentListProps {
  userId: string;
  userRole: "patient" | "doctor";
}

const AppointmentList = ({ userId, userRole }: AppointmentListProps) => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchAppointments();

    const channel = supabase
      .channel("appointments-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
        },
        () => {
          fetchAppointments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, userRole]);

  const fetchAppointments = async () => {
    let query = supabase
      .from("appointments")
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(full_name, email),
        doctor:profiles!appointments_doctor_id_fkey(full_name, email)
      `)
      .order("appointment_date", { ascending: true });

    if (userRole === "patient") {
      query = query.eq("patient_id", userId);
    }

    const { data, error } = await query;

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load appointments",
      });
    } else {
      setAppointments(data || []);
    }
    setLoading(false);
  };

  const updateAppointmentStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", id);

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update appointment status",
      });
    } else {
      toast({
        title: "Success",
        description: "Appointment status updated",
      });
      fetchAppointments();
    }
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

  if (loading) {
    return <div>Loading appointments...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        {appointments.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No appointments found</p>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <div
                key={appointment.id}
                className="border rounded-lg p-4 space-y-3 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span className="font-medium">
                        {format(new Date(appointment.appointment_date), "PPP")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>{format(new Date(appointment.appointment_date), "p")}</span>
                    </div>
                  </div>
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status}
                  </Badge>
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">
                      {userRole === "patient" ? "Doctor" : "Patient"}:
                    </span>{" "}
                    {userRole === "patient"
                      ? appointment.doctor?.full_name || "Not assigned"
                      : appointment.patient?.full_name}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Reason:</span> {appointment.reason}
                  </p>
                  {appointment.notes && (
                    <p className="text-sm">
                      <span className="font-medium">Notes:</span> {appointment.notes}
                    </p>
                  )}
                </div>

                {userRole === "doctor" && appointment.status === "pending" && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => updateAppointmentStatus(appointment.id, "confirmed")}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateAppointmentStatus(appointment.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AppointmentList;
