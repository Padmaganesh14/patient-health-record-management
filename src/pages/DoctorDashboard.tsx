import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Users, Calendar, FileText, LogOut } from "lucide-react";
import AppointmentList from "@/components/appointments/AppointmentList";
import PatientsList from "@/components/patients/PatientsList";
import { ModeToggle } from "@/components/mode-toggle";


const DoctorDashboard = () => {

  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ appointments: 0, patients: 0, reports: 0 });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("DoctorDashboard: Checking auth...");
        const profileData = await api.auth.getProfile();
        console.log("DoctorDashboard: Profile data:", profileData);

        if (!profileData || profileData.role !== "doctor") {
          console.warn("DoctorDashboard: Not a doctor or no profile, redirecting...");
          navigate(profileData?.role === "patient" ? "/patient" : "/auth");
          return;
        }

        setProfile(profileData);
        setUser(profileData);


        const statsData = await api.dashboard.getStats();
        setStats(statsData);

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
            <p className="text-sm text-muted-foreground">Dr. {profile?.fullName}</p>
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
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.appointments}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
              <Users className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.patients}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Medical Reports</CardTitle>
              <FileText className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.reports}</div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <AppointmentList userId={user?.id ?? ""} userRole="doctor" />
          <PatientsList />
        </div>
      </main>
    </div>
  );
};

export default DoctorDashboard;
