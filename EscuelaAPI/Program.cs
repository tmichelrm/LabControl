using System.Text.Json.Serialization;
using EscuelaAPI.Hubs;
using EscuelaAPI.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<LabDbContext>(opciones =>
    opciones.UseSqlServer(builder.Configuration.GetConnectionString("SqlServerConnection"))
);

builder.Services.AddCors(opciones =>
    opciones.AddPolicy("EscuelaPolicy", policy =>
        policy.WithOrigins(
            "http://localhost:4200",
            "http://192.168.1.90:4200")
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()
    )
);

// Add services to the container.

builder.Services.AddControllers().AddJsonOptions(
    x => x.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles
);
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddSignalR().AddJsonProtocol(opciones =>
{
    opciones.PayloadSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthorization();

app.UseCors("EscuelaPolicy");
app.UseWebSockets();

app.MapControllers();
app.MapHub<LabHub>("/hub/lab");

app.Run();


//dotnet ef dbcontext scaffold "name=SqlServerConnection" Microsoft.EntityFrameworkCore.SqlServer -o Models --no-pluralize --force