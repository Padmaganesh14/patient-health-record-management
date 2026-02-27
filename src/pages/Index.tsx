import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Calendar, FileText, Shield, Users } from "lucide-react";
import heroImage from "@/assets/hero-medical.jpg";
import { ModeToggle } from "@/components/mode-toggle";

const Index = () => {

  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const profile = await api.auth.getProfile() as any;
        if (profile?.role === "patient") {
          navigate("/patient");
        } else if (profile?.role === "doctor") {
          navigate("/doctor");
        }
      } catch (error) {

        // Not logged in or error, stay on index
      }
    };

    checkAuth();
  }, [navigate]);


  return (
    <div className="min-h-screen">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">MediLink</h1>
          <ModeToggle />
        </div>
      </header>
      {/* Hero Section */}

      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-5xl font-bold leading-tight">
                  Your Health Records,
                  <span className="block text-primary">Securely Connected</span>
                </h1>
                <p className="text-xl text-muted-foreground">
                  MediLink brings together patients and healthcare providers through a secure,
                  modern platform for managing appointments and medical records.
                </p>
              </div>
              <div className="flex gap-4">
                <Button size="lg" onClick={() => navigate("/auth")} className="group">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>
                  Login
                </Button>
              </div>
            </div>
            <div className="relative">
              <img
                src={heroImage}
                alt="Healthcare professionals collaborating"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Complete Healthcare Management</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Everything you need to manage your healthcare journey in one secure platform
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-2 hover:shadow-lg transition-all">
              <CardContent className="pt-6">
                <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Patient Portal</h3>
                <p className="text-sm text-muted-foreground">
                  Access your medical history, book appointments, and upload reports
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:shadow-lg transition-all">
              <CardContent className="pt-6">
                <div className="bg-accent/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Calendar className="h-6 w-6 text-accent" />
                </div>
                <h3 className="font-semibold mb-2">Appointment Booking</h3>
                <p className="text-sm text-muted-foreground">
                  Schedule and manage appointments with healthcare providers
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:shadow-lg transition-all">
              <CardContent className="pt-6">
                <div className="bg-success/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <FileText className="h-6 w-6 text-success" />
                </div>
                <h3 className="font-semibold mb-2">Medical Records</h3>
                <p className="text-sm text-muted-foreground">
                  Securely store and access all your medical documents
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:shadow-lg transition-all">
              <CardContent className="pt-6">
                <div className="bg-primary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Doctor Dashboard</h3>
                <p className="text-sm text-muted-foreground">
                  Comprehensive tools for managing patients and appointments
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <Card className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
            <CardContent className="py-12 text-center space-y-4">
              <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
              <p className="text-lg opacity-90 max-w-2xl mx-auto">
                Join MediLink today and experience seamless healthcare management
              </p>
              <Button size="lg" variant="secondary" onClick={() => navigate("/auth")}>
                Create Your Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Index;
