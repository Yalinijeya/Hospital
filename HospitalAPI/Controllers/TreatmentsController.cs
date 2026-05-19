using Microsoft.AspNetCore.Mvc;
using HospitalAPI.Services;
using HospitalAPI.Models;

namespace HospitalAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TreatmentsController : ControllerBase
    {
        private readonly HospitalDbService _dbService;

        public TreatmentsController(HospitalDbService dbService)
        {
            _dbService = dbService;
        }

        [HttpGet]
        public ActionResult<IEnumerable<Treatment>> GetTreatments()
        {
            try
            {
                var treatments = _dbService.GetTreatments();
                return Ok(treatments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while retrieving treatments.", error = ex.Message });
            }
        }
    }
}
