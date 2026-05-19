namespace HospitalAPI.Models
{
    public class Treatment
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string Duration { get; set; } = string.Empty;
        public string PriceRange { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public List<string> Benefits { get; set; } = new();
    }
}
