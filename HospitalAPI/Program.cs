using HospitalAPI.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddOpenApi();

// Register the custom Hospital Database Service as a Singleton
builder.Services.AddSingleton<HospitalDbService>();

// Add support for Controllers
builder.Services.AddControllers();

// Configure CORS for frontend access
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngularClient", policy =>
    {
        policy.WithOrigins("http://localhost:4200", "https://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

// Enable CORS
app.UseCors("AllowAngularClient");

// Serve Angular static files
app.UseDefaultFiles();
app.UseStaticFiles();

// Enable authorization middleware (optional but standard)
app.UseAuthorization();

// Map controller routes
app.MapControllers();

// Fallback to Angular's index.html for client-side routing
app.MapFallbackToFile("index.html");

app.Run();

