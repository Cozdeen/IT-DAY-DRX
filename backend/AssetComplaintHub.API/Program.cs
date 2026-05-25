using AssetComplaintHub.API.Data;
using AssetComplaintHub.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using QuestPDF.Infrastructure;
using System.Text;

QuestPDF.Settings.License = LicenseType.Community;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(o =>
{
    o.MultipartBodyLengthLimit = 12 * 1024 * 1024; // 12 MB
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "Asset Complaint Hub API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization", Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer", BearerFormat = "JWT", In = ParameterLocation.Header,
        Description = "Enter: Bearer {token}",
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key not configured in appsettings.json");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.MapInboundClaims = false;
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            RoleClaimType = "role",
            NameClaimType = "employeeId",
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<PdfReportService>();

builder.Services.AddCors(opt =>
    opt.AddPolicy("Frontend", p =>
        p.WithOrigins("http://localhost:5173", "http://localhost:3000")
         .AllowAnyHeader()
         .AllowAnyMethod()));

var app = builder.Build();

app.Urls.Add("http://localhost:5000");

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();

    await db.Database.ExecuteSqlRawAsync(@"
        IF NOT EXISTS (
            SELECT 1 FROM sys.objects
            WHERE object_id = OBJECT_ID(N'[dbo].[COMPLAINT_ATTACHMENT]') AND type = N'U'
        )
        BEGIN
            CREATE TABLE [dbo].[COMPLAINT_ATTACHMENT] (
                [AttachmentId]  INT           IDENTITY(1,1) NOT NULL,
                [ComplaintId]   INT           NOT NULL,
                [FileName]      NVARCHAR(500) NOT NULL,
                [FilePath]      NVARCHAR(1000) NOT NULL,
                [FileSize]      BIGINT        NOT NULL DEFAULT 0,
                [ContentType]   NVARCHAR(200) NOT NULL,
                [UploadedById]  INT           NOT NULL,
                [UploadedAt]    DATETIME2     NOT NULL DEFAULT GETUTCDATE(),
                CONSTRAINT [PK_COMPLAINT_ATTACHMENT] PRIMARY KEY ([AttachmentId]),
                CONSTRAINT [FK_COMPLAINT_ATTACHMENT_COMPLAINT]
                    FOREIGN KEY ([ComplaintId]) REFERENCES [dbo].[COMPLAINT]([ComplaintId]) ON DELETE CASCADE,
                CONSTRAINT [FK_COMPLAINT_ATTACHMENT_EMPLOYEE]
                    FOREIGN KEY ([UploadedById]) REFERENCES [dbo].[EMPLOYEE]([EmployeeId])
            );
        END");

    await DataSeeder.SeedAsync(db);
}

app.UseExceptionHandler(errApp => errApp.Run(async ctx =>
{
    ctx.Response.ContentType = "application/json";
    ctx.Response.StatusCode  = 500;
    var ex = ctx.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>()?.Error;
    await ctx.Response.WriteAsJsonAsync(new { error = ex?.Message, inner = ex?.InnerException?.Message, stack = ex?.StackTrace });
}));

app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Asset Complaint Hub v1"));

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
