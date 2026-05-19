using System;

namespace HospitalAPI.Models
{
    public class Appointment
    {
        public string Id { get; set; } = Guid.NewGuid().ToString("N");
        public string PatientName { get; set; } = string.Empty;
        public int PatientAge { get; set; }
        public string Phone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string TreatmentId { get; set; } = string.Empty;
        public string TreatmentName { get; set; } = string.Empty;
        public string AppointmentDate { get; set; } = string.Empty; // Format: YYYY-MM-DD
        public string TimeSlot { get; set; } = string.Empty; // e.g. "09:00 AM - 10:00 AM"
        public string Message { get; set; } = string.Empty;
        public string Status { get; set; } = "Pending"; // Pending, Confirmed, Completed, Cancelled
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
