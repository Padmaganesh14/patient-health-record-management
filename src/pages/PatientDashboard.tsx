import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Calendar, FileText, LogOut, Plus } from "lucide-react";
import AppointmentList from "@/components/appointments/AppointmentList";
import BookAppointmentDialog from "@/components/appointments/BookAppointmentDialog";
import MedicalReportsList from "@/components/reports/MedicalReportsList";
import UploadReportDialog from "@/components/reports/UploadReportDialog";
import { ModeToggle } from "@/components/mode-toggle";


const PatientDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("PatientDashboard: Checking auth...");
        const profileData = await api.auth.getProfile();
        console.log("PatientDashboard: Profile data:", profileData);

        if (!profileData) {
          console.warn("PatientDashboard: No profile, redirecting to auth");
          navigate("/auth");
          return;
        }

        if (profileData.role !== "patient") {
          console.warn("PatientDashboard: Not a patient, redirecting to doctor");
          navigate("/doctor");
          return;
        }

        setProfile(profileData);
        setUser(profileData);

        setLoading(false);
      } catch (error) {
        console.error("Auth error:", error);
        navigate("/auth");
      }
    };

    checkAuth();
  }, [navigate, toast]);

  const handleLogout = async () => {
    await api.auth.signOut();
    localStorage.removeItem('user');
    toast({
      title: "Logged out",
      description: "You've been logged out successfully.",
    });
    navigate("/");
  };



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">MediLink</h1>
            <p className="text-sm text-muted-foreground">Welcome, {profile?.fullName}</p>
          </div>
          <div className="flex items-center gap-4">
            <ModeToggle />
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>

        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                My Appointments
              </CardTitle>
              <CardDescription>View and manage your appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <BookAppointmentDialog patientId={user?.id ?? ""}>
                <Button className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Book New Appointment
                </Button>
              </BookAppointmentDialog>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-accent" />
                Medical Reports
              </CardTitle>
              <CardDescription>Upload and access your medical documents</CardDescription>
            </CardHeader>
            <CardContent>
              <UploadReportDialog patientId={user?.id ?? ""}>
                <Button variant="outline" className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Upload New Report
                </Button>
              </UploadReportDialog>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <AppointmentList userId={user?.id ?? ""} userRole="patient" />
          <MedicalReportsList userId={user?.id ?? ""} userRole="patient" />
        </div>
      </main>
    </div>
  );
};

export default PatientDashboard;
