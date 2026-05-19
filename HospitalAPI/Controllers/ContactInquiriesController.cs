using Microsoft.AspNetCore.Mvc;
using HospitalAPI.Services;
using HospitalAPI.Models;

namespace HospitalAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ContactInquiriesController : ControllerBase
    {
        private readonly HospitalDbService _dbService;

        public ContactInquiriesController(HospitalDbService dbService)
        {
            _dbService = dbService;
        }

        [HttpGet]
        public ActionResult<IEnumerable<ContactInquiry>> GetInquiries()
        {
            try
            {
                var inquiries = _dbService.GetInquiries();
                return Ok(inquiries);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while retrieving contact inquiries.", error = ex.Message });
            }
        }

        [HttpPost]
        public ActionResult<ContactInquiry> SubmitInquiry([FromBody] ContactInquiry inquiry)
        {
            try
            {
                if (inquiry == null)
                {
                    return BadRequest(new { message = "Invalid inquiry details." });
                }

                if (string.IsNullOrWhiteSpace(inquiry.Name))
                {
                    return BadRequest(new { message = "Name is required." });
                }

                if (string.IsNullOrWhiteSpace(inquiry.Email) && string.IsNullOrWhiteSpace(inquiry.Phone))
                {
                    return BadRequest(new { message = "Either Email or Phone number is required." });
                }

                if (string.IsNullOrWhiteSpace(inquiry.Subject))
                {
                    return BadRequest(new { message = "Subject is required." });
                }

                if (string.IsNullOrWhiteSpace(inquiry.Message))
                {
                    return BadRequest(new { message = "Message body is required." });
                }

                var created = _dbService.AddInquiry(inquiry);
                return CreatedAtAction(nameof(GetInquiries), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while saving the inquiry.", error = ex.Message });
            }
        }

        [HttpPut("{id}/read")]
        public ActionResult<ContactInquiry> MarkAsRead(string id)
        {
            try
            {
                var updated = _dbService.MarkInquiryAsRead(id);
                if (updated == null)
                {
                    return NotFound(new { message = $"Inquiry with ID {id} not found." });
                }

                return Ok(updated);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while marking the inquiry as read.", error = ex.Message });
            }
        }
    }
}
