import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const appointmentSchema = z.object({
  appointmentDate: z.string().nonempty("Date and time are required"),
  reason: z.string().min(5, "Reason must be at least 5 characters"),
});

interface BookAppointmentDialogProps {
  patientId: string;
  children: React.ReactNode;
}

const BookAppointmentDialog = ({ patientId, children }: BookAppointmentDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      const data = appointmentSchema.parse({
        appointmentDate: formData.get("appointment-date"),
        reason: formData.get("reason"),
      });

      setLoading(true);

      const { error } = await supabase.from("appointments").insert({
        patient_id: patientId,
        appointment_date: new Date(data.appointmentDate).toISOString(),
        reason: data.reason,
        notes: formData.get("notes") as string,
      });

      if (error) throw error;

      toast({
        title: "Appointment booked!",
        description: "Your appointment has been scheduled successfully.",
      });

      setOpen(false);
      (e.target as HTMLFormElement).reset();
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: error.errors[0].message,
        });
      } else if (error instanceof Error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            Schedule a new appointment with a healthcare provider
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="appointment-date">Date & Time</Label>
            <Input
              id="appointment-date"
              name="appointment-date"
              type="datetime-local"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Visit</Label>
            <Textarea
              id="reason"
              name="reason"
              placeholder="Describe the reason for your appointment"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Any additional information"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Booking..." : "Book Appointment"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BookAppointmentDialog;
