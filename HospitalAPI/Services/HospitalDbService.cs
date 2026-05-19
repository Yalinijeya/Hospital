using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Threading;
using HospitalAPI.Models;

namespace HospitalAPI.Services
{
    public class HospitalDbService
    {
        private readonly string _dbFilePath;
        private readonly SemaphoreSlim _lock = new(1, 1);

        public class DbData
        {
            public List<Treatment> Treatments { get; set; } = new();
            public List<Appointment> Appointments { get; set; } = new();
            public List<ContactInquiry> Inquiries { get; set; } = new();
        }

        public HospitalDbService()
        {
            var appDataFolder = Path.Combine(AppContext.BaseDirectory, "App_Data");
            if (!Directory.Exists(appDataFolder))
            {
                Directory.CreateDirectory(appDataFolder);
            }
            _dbFilePath = Path.Combine(appDataFolder, "hospital_db.json");
            InitializeDatabase();
        }

        private void InitializeDatabase()
        {
            _lock.Wait();
            try
            {
                if (!File.Exists(_dbFilePath))
                {
                    var initialData = GetSeedData();
                    var json = JsonSerializer.Serialize(initialData, new JsonSerializerOptions { WriteIndented = true });
                    File.WriteAllText(_dbFilePath, json);
                }
                else
                {
                    // Verify and merge seed treatments in case the schema updated
                    var existingJson = File.ReadAllText(_dbFilePath);
                    var data = JsonSerializer.Deserialize<DbData>(existingJson);
                    if (data == null || data.Treatments == null || data.Treatments.Count == 0)
                    {
                        data = data ?? new DbData();
                        data.Treatments = GetSeedData().Treatments;
                        var json = JsonSerializer.Serialize(data, new JsonSerializerOptions { WriteIndented = true });
                        File.WriteAllText(_dbFilePath, json);
                    }
                }
            }
            finally
            {
                _lock.Release();
            }
        }

        private DbData GetSeedData()
        {
            var data = new DbData();

            // Populate Treatments
            data.Treatments = new List<Treatment>
            {
                new Treatment
                {
                    Id = "abhyangam",
                    Name = "Abhyangam (Ayurvedic Body Massage)",
                    Description = "A rejuvenating full-body massage using warm, herb-infused oils customized to your unique dosha profile. Highly effective for stress, blood circulation, stiffness, and sleep quality.",
                    Category = "Massage & Rejuvenation",
                    Duration = "60 Minutes",
                    PriceRange = "LKR 3,500 - 5,000",
                    ImageUrl = "massage.jpg",
                    Benefits = new List<string> { "Reduces anxiety and stress", "Relieves muscle soreness and joint stiffness", "Enhances blood circulation", "Promotes deep, restful sleep" }
                },
                new Treatment
                {
                    Id = "shirodhara",
                    Name = "Shirodhara (Mind & Nerve Rejuvenation)",
                    Description = "A specialized therapy where warm medicated liquids or oils are poured in a continuous, gentle stream onto the forehead (the 'third eye'). Induces a deep state of relaxation.",
                    Category = "Massage & Rejuvenation",
                    Duration = "45 Minutes",
                    PriceRange = "LKR 4,500 - 6,000",
                    ImageUrl = "shirodhara.jpg",
                    Benefits = new List<string> { "Relieves severe migraines and chronic headaches", "Combats insomnia and sleep disorders", "Calms the central nervous system", "Enhances focus and mental clarity" }
                },
                new Treatment
                {
                    Id = "balachikitsa",
                    Name = "Balachikitsa (Pediatric Siddha & Ayurvedic Care)",
                    Description = "Gentle and completely safe traditional treatments focusing on children's health, common pediatric ailments, respiratory allergies, digestive strengthening, and natural immune system boosting.",
                    Category = "Children's Health",
                    Duration = "30 Minutes Consultation",
                    PriceRange = "LKR 1,500 - 2,500",
                    ImageUrl = "children_health.jpg",
                    Benefits = new List<string> { "Treats recurrent coughs, colds, and asthma", "Improves appetite and nutrient absorption", "Boosts cognitive growth and bone strength", "100% safe, non-toxic herbal formulations" }
                },
                new Treatment
                {
                    Id = "vatha-arthritis",
                    Name = "Vatha Joint & Pain Relief Therapy",
                    Description = "Comprehensive treatment targeting skeletal and joint disorders using Kizhi (herbal poultices) and local oil bastis. Specifically designed for arthritis, sciatica, and cervical spondylosis.",
                    Category = "Pain Management",
                    Duration = "60 Minutes",
                    PriceRange = "LKR 3,000 - 4,500",
                    ImageUrl = "joint_pain.jpg",
                    Benefits = new List<string> { "Reduces joint inflammation and swelling", "Restores joint mobility and flexibility", "Provides relief from chronic back and neck pain", "Nourishes degenerate bone and cartilages" }
                },
                new Treatment
                {
                    Id = "skin-allergy",
                    Name = "Skin & Allergy Siddha Treatment",
                    Description = "Detoxification plans and traditional external herbal pastes that address root causes of chronic skin diseases like eczema, psoriasis, acne, hives, and dry allergic rashes.",
                    Category = "Chronic Diseases",
                    Duration = "45 Minutes Consultation",
                    PriceRange = "LKR 2,000 - 3,500",
                    ImageUrl = "skin_care.jpg",
                    Benefits = new List<string> { "Purifies blood and eliminates bodily toxins", "Controls itching, scaling, and skin redness", "Addresses root causes instead of temporary patches", "Restores healthy, radiant skin texture" }
                },
                new Treatment
                {
                    Id = "kayakalpa",
                    Name = "Kayakalpa (Vitality & Anti-Aging)",
                    Description = "The ultimate Siddha rejuvenation therapy designed to slow down cellular aging, restore energy reserves, balance the three doshas, and promote overall physical and mental longevity.",
                    Category = "General Wellness",
                    Duration = "75 Minutes",
                    PriceRange = "LKR 5,000 - 7,500",
                    ImageUrl = "wellness.jpg",
                    Benefits = new List<string> { "Rejuvenates bodily cells and nervous network", "Retards premature aging processes", "Strengthens immune defenses", "Boosts metabolic fire and mental vitality" }
                }
            };

            // Seed some mock appointments
            data.Appointments = new List<Appointment>
            {
                new Appointment
                {
                    Id = "1",
                    PatientName = "Kamalanathan Sivagnanam",
                    PatientAge = 48,
                    Phone = "0771234567",
                    Email = "kamalanathan@example.com",
                    TreatmentId = "vatha-arthritis",
                    TreatmentName = "Vatha Joint & Pain Relief Therapy",
                    AppointmentDate = DateTime.Now.AddDays(1).ToString("yyyy-MM-dd"),
                    TimeSlot = "10:00 AM - 11:00 AM",
                    Message = "Severe knee arthritis pain, particularly painful in the mornings. Looking for deep Kizhi therapy.",
                    Status = "Confirmed",
                    CreatedAt = DateTime.UtcNow.AddHours(-12)
                },
                new Appointment
                {
                    Id = "2",
                    PatientName = "Mathusha Kandeepan",
                    PatientAge = 6,
                    Phone = "0779876543",
                    Email = "mathushak@example.com",
                    TreatmentId = "balachikitsa",
                    TreatmentName = "Balachikitsa (Pediatric Siddha & Ayurvedic Care)",
                    AppointmentDate = DateTime.Now.AddDays(2).ToString("yyyy-MM-dd"),
                    TimeSlot = "02:00 PM - 03:00 PM",
                    Message = "Sufferer of recurrent wheezing and cold during rainy seasons. Seeking Dr. Sarmilan's advice.",
                    Status = "Pending",
                    CreatedAt = DateTime.UtcNow.AddHours(-6)
                },
                new Appointment
                {
                    Id = "3",
                    PatientName = "Arjuna Ratnayake",
                    PatientAge = 35,
                    Phone = "0714567890",
                    Email = "arjuna.ratna@example.com",
                    TreatmentId = "shirodhara",
                    TreatmentName = "Shirodhara (Mind & Nerve Rejuvenation)",
                    AppointmentDate = DateTime.Now.AddDays(3).ToString("yyyy-MM-dd"),
                    TimeSlot = "11:00 AM - 12:00 PM",
                    Message = "Dealing with immense work pressure, insomnia, and headaches.",
                    Status = "Pending",
                    CreatedAt = DateTime.UtcNow.AddHours(-2)
                }
            };

            // Seed some mock inquiries
            data.Inquiries = new List<ContactInquiry>
            {
                new ContactInquiry
                {
                    Id = "q1",
                    Name = "Suresh Navaratnam",
                    Email = "suresh.n@example.com",
                    Phone = "0773322114",
                    Subject = "Opening Hours on Sundays",
                    Message = "Hello Dr. Sarmilan, I wanted to know if the hospital is open on Sundays for consultations? I live in Colombo and am visiting Jaffna next weekend.",
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                },
                new ContactInquiry
                {
                    Id = "q2",
                    Name = "Priya Logendran",
                    Email = "priya.l@example.com",
                    Phone = "0768877665",
                    Subject = "Ayurvedic Massage Voucher",
                    Message = "Do you offer gift vouchers for a full body massage (Abhyangam)? I would like to purchase one for my mother's birthday.",
                    IsRead = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                }
            };

            return data;
        }

        private DbData ReadFromFile()
        {
            var json = File.ReadAllText(_dbFilePath);
            return JsonSerializer.Deserialize<DbData>(json) ?? new DbData();
        }

        private void WriteToFile(DbData data)
        {
            var json = JsonSerializer.Serialize(data, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_dbFilePath, json);
        }

        // Treatments API Methods
        public List<Treatment> GetTreatments()
        {
            _lock.Wait();
            try
            {
                return ReadFromFile().Treatments;
            }
            finally
            {
                _lock.Release();
            }
        }

        // Appointments API Methods
        public List<Appointment> GetAppointments()
        {
            _lock.Wait();
            try
            {
                var list = ReadFromFile().Appointments;
                list.Sort((a, b) => b.CreatedAt.CompareTo(a.CreatedAt));
                return list;
            }
            finally
            {
                _lock.Release();
            }
        }

        public Appointment AddAppointment(Appointment appointment)
        {
            _lock.Wait();
            try
            {
                var data = ReadFromFile();
                appointment.Id = Guid.NewGuid().ToString("N");
                appointment.CreatedAt = DateTime.UtcNow;
                appointment.Status = "Pending";
                
                // Lookup Treatment Name if not supplied
                if (string.IsNullOrEmpty(appointment.TreatmentName))
                {
                    var treatment = data.Treatments.Find(t => t.Id == appointment.TreatmentId);
                    if (treatment != null)
                    {
                        appointment.TreatmentName = treatment.Name;
                    }
                }

                data.Appointments.Add(appointment);
                WriteToFile(data);
                return appointment;
            }
            finally
            {
                _lock.Release();
            }
        }

        public Appointment? UpdateAppointmentStatus(string id, string status)
        {
            _lock.Wait();
            try
            {
                var data = ReadFromFile();
                var app = data.Appointments.Find(a => a.Id == id);
                if (app != null)
                {
                    app.Status = status;
                    WriteToFile(data);
                }
                return app;
            }
            finally
            {
                _lock.Release();
            }
        }

        // Inquiries API Methods
        public List<ContactInquiry> GetInquiries()
        {
            _lock.Wait();
            try
            {
                var list = ReadFromFile().Inquiries;
                list.Sort((a, b) => b.CreatedAt.CompareTo(a.CreatedAt));
                return list;
            }
            finally
            {
                _lock.Release();
            }
        }

        public ContactInquiry AddInquiry(ContactInquiry inquiry)
        {
            _lock.Wait();
            try
            {
                var data = ReadFromFile();
                inquiry.Id = Guid.NewGuid().ToString("N");
                inquiry.CreatedAt = DateTime.UtcNow;
                inquiry.IsRead = false;
                
                data.Inquiries.Add(inquiry);
                WriteToFile(data);
                return inquiry;
            }
            finally
            {
                _lock.Release();
            }
        }

        public ContactInquiry? MarkInquiryAsRead(string id)
        {
            _lock.Wait();
            try
            {
                var data = ReadFromFile();
                var inq = data.Inquiries.Find(i => i.Id == id);
                if (inq != null)
                {
                    inq.IsRead = true;
                    WriteToFile(data);
                }
                return inq;
            }
            finally
            {
                _lock.Release();
            }
        }
    }
}
