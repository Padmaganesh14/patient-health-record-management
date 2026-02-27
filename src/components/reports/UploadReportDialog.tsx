import { useState } from "react";
import { api } from "@/lib/api";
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

const reportSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  file: z.instanceof(File).refine((file) => file.size <= 10485760, {
    message: "File size must be less than 10MB",
  }),
});

interface UploadReportDialogProps {
  patientId: string;
  children: React.ReactNode;
}

const UploadReportDialog = ({ patientId, children }: UploadReportDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const fileInput = formData.get("file") as File;

    try {
      const data = reportSchema.parse({
        title: formData.get("title"),
        file: fileInput,
      });

      setLoading(true);

      // Clean filename for URL safety
      const safeFileName = fileInput.name.replace(/[^a-zA-Z0-9.]/g, '_');
      const filePath = `reports/${patientId}/${Date.now()}_${safeFileName}`;

      console.log("Attempting upload to:", filePath);
      const fileUrl = await api.reports.uploadFile(fileInput, filePath);
      console.log("File uploaded successfully, URL:", fileUrl);

      await api.reports.create({
        title: data.title,
        description: formData.get("description") as string,
        fileUrl,
        fileName: fileInput.name,
      });


      toast({
        title: "Report uploaded!",
        description: "Your medical report has been uploaded successfully.",
      });

      setOpen(false);
      (e.target as HTMLFormElement).reset();

    } catch (error) {
      console.error("Upload process failed:", error);
      if (error instanceof z.ZodError) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: error.errors[0].message,
        });
      } else if (error instanceof Error) {
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: error.message || "An unexpected error occurred during upload.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: "An unexpected error occurred during upload.",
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
          <DialogTitle>Upload Medical Report</DialogTitle>
          <DialogDescription>
            Upload your medical documents (PDF, JPG, PNG - Max 10MB)
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Report Title</Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g., Blood Test Results"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Brief description of the report"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="file">Select File</Label>
            <Input
              id="file"
              name="file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Uploading..." : "Upload Report"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UploadReportDialog;
