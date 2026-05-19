using Microsoft.AspNetCore.Mvc;
using HospitalAPI.Services;
using HospitalAPI.Models;

namespace HospitalAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AppointmentsController : ControllerBase
    {
        private readonly HospitalDbService _dbService;

        public AppointmentsController(HospitalDbService dbService)
        {
            _dbService = dbService;
        }

        [HttpGet]
        public ActionResult<IEnumerable<Appointment>> GetAppointments()
        {
            try
            {
                var appointments = _dbService.GetAppointments();
                return Ok(appointments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while retrieving appointments.", error = ex.Message });
            }
        }

        [HttpPost]
        public ActionResult<Appointment> BookAppointment([FromBody] Appointment appointment)
        {
            try
            {
                if (appointment == null)
                {
                    return BadRequest(new { message = "Invalid appointment details." });
                }

                // Simple validation
                if (string.IsNullOrWhiteSpace(appointment.PatientName))
                {
                    return BadRequest(new { message = "Patient name is required." });
                }

                if (appointment.PatientAge <= 0 || appointment.PatientAge > 120)
                {
                    return BadRequest(new { message = "Please enter a valid age." });
                }

                if (string.IsNullOrWhiteSpace(appointment.Phone))
                {
                    return BadRequest(new { message = "Phone number is required." });
                }

                if (string.IsNullOrWhiteSpace(appointment.TreatmentId))
                {
                    return BadRequest(new { message = "Please select a treatment." });
                }

                if (string.IsNullOrWhiteSpace(appointment.AppointmentDate))
                {
                    return BadRequest(new { message = "Appointment date is required." });
                }

                if (string.IsNullOrWhiteSpace(appointment.TimeSlot))
                {
                    return BadRequest(new { message = "Preferred time slot is required." });
                }

                var created = _dbService.AddAppointment(appointment);
                return CreatedAtAction(nameof(GetAppointments), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while booking the appointment.", error = ex.Message });
            }
        }

        public class UpdateStatusRequest
        {
            public string Status { get; set; } = string.Empty;
        }

        [HttpPut("{id}/status")]
        public ActionResult<Appointment> UpdateStatus(string id, [FromBody] UpdateStatusRequest request)
        {
            try
            {
                if (request == null || string.IsNullOrWhiteSpace(request.Status))
                {
                    return BadRequest(new { message = "Status cannot be empty." });
                }

                string normalizedStatus = request.Status.Trim();
                var validStatuses = new[] { "Pending", "Confirmed", "Completed", "Cancelled" };
                if (!validStatuses.Contains(normalizedStatus))
                {
                    return BadRequest(new { message = $"Invalid status. Valid options are: {string.Join(", ", validStatuses)}" });
                }

                var updated = _dbService.UpdateAppointmentStatus(id, normalizedStatus);
                if (updated == null)
                {
                    return NotFound(new { message = $"Appointment with ID {id} not found." });
                }

                return Ok(updated);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating the status.", error = ex.Message });
            }
        }
    }
}
