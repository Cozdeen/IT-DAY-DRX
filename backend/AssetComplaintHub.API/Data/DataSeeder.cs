using AssetComplaintHub.API.Models;
using Microsoft.EntityFrameworkCore;

namespace AssetComplaintHub.API.Data;

public static class DataSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        await EnsureMasterAdminAsync(db);

        if (await db.Departments.AnyAsync(d => d.Name == "IT Department")) return;

        var departments = new List<Department>
        {
            new() { Name = "IT Department",      Description = "Manages all IT infrastructure, hardware and software assets" },
            new() { Name = "Finance Department", Description = "Manages financial operations and reporting" },
            new() { Name = "HR Department",      Description = "Human resources, recruitment and employee management" },
        };
        await db.Departments.AddRangeAsync(departments);
        await db.SaveChangesAsync();

        var pwdHash = BCrypt.Net.BCrypt.HashPassword("Admin@123");

        var employees = new List<Employee>
        {
            new() { FirstName = "Alex",     LastName = "Admin",    Email = "admin@demo.com",   PasswordHash = pwdHash, Role = "ADMIN",            DepartmentId = departments[0].DepartmentId },
            new() { FirstName = "Maria",    LastName = "IT",       Email = "resp.it@demo.com", PasswordHash = pwdHash, Role = "DEPT_RESPONSIBLE", DepartmentId = departments[0].DepartmentId },
            new() { FirstName = "Ion",      LastName = "Finance",  Email = "resp.fin@demo.com",PasswordHash = pwdHash, Role = "DEPT_RESPONSIBLE", DepartmentId = departments[1].DepartmentId },
            new() { FirstName = "Elena",    LastName = "HR",       Email = "resp.hr@demo.com", PasswordHash = pwdHash, Role = "DEPT_RESPONSIBLE", DepartmentId = departments[2].DepartmentId },
            new() { FirstName = "Andrei",   LastName = "User",     Email = "user1@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[0].DepartmentId },
            new() { FirstName = "Ana",      LastName = "User",     Email = "user2@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[0].DepartmentId },
            new() { FirstName = "Mihai",    LastName = "User",     Email = "user3@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[1].DepartmentId },
            new() { FirstName = "Cristina", LastName = "User",     Email = "user4@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[1].DepartmentId },
            new() { FirstName = "George",   LastName = "User",     Email = "user5@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[2].DepartmentId },
            new() { FirstName = "Laura",    LastName = "User",     Email = "user6@demo.com",   PasswordHash = pwdHash, Role = "USER",            DepartmentId = departments[2].DepartmentId },
        };
        await db.Employees.AddRangeAsync(employees);
        await db.SaveChangesAsync();

        departments[0].ResponsibleId = employees[1].EmployeeId;
        departments[1].ResponsibleId = employees[2].EmployeeId;
        departments[2].ResponsibleId = employees[3].EmployeeId;
        await db.SaveChangesAsync();

        var assets = new List<Asset>
        {
            new() { Name = "Dell Latitude 5520",      AssetTag = "IT-LPT-001",  Type = "LAPTOP",          SerialNumber = "DLL5520001",   PurchaseDate = new DateOnly(2022,  3, 15), AssignedToId = employees[4].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Dell Latitude 5520",      AssetTag = "IT-LPT-002",  Type = "LAPTOP",          SerialNumber = "DLL5520002",   PurchaseDate = new DateOnly(2022,  3, 15), AssignedToId = employees[5].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "HP EliteBook 840",        AssetTag = "IT-LPT-003",  Type = "LAPTOP",          SerialNumber = "HPEB840001",   PurchaseDate = new DateOnly(2021,  7, 20), AssignedToId = employees[1].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "LG 27\" Monitor",         AssetTag = "IT-MON-001",  Type = "MONITOR",         SerialNumber = "LG27001",      PurchaseDate = new DateOnly(2022,  3, 15), AssignedToId = employees[4].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "LG 27\" Monitor",         AssetTag = "IT-MON-002",  Type = "MONITOR",         SerialNumber = "LG27002",      PurchaseDate = new DateOnly(2022,  3, 15), AssignedToId = employees[5].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Lenovo ThinkPad X1",      AssetTag = "FIN-LPT-001", Type = "LAPTOP",          SerialNumber = "LNVX1001",     PurchaseDate = new DateOnly(2023,  1, 10), AssignedToId = employees[6].EmployeeId, DepartmentId = departments[1].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Lenovo ThinkPad X1",      AssetTag = "FIN-LPT-002", Type = "LAPTOP",          SerialNumber = "LNVX1002",     PurchaseDate = new DateOnly(2023,  1, 10), AssignedToId = employees[7].EmployeeId, DepartmentId = departments[1].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Dell UltraSharp 24\"",    AssetTag = "FIN-MON-001", Type = "MONITOR",         SerialNumber = "DUS24001",     PurchaseDate = new DateOnly(2023,  1, 10), AssignedToId = employees[6].EmployeeId, DepartmentId = departments[1].DepartmentId, Status = "ACTIVE" },
            new() { Name = "iPhone 13 Pro",           AssetTag = "FIN-PHN-001", Type = "PHONE",           SerialNumber = "IPHONE13001",  PurchaseDate = new DateOnly(2022, 11,  1), AssignedToId = employees[2].EmployeeId, DepartmentId = departments[1].DepartmentId, Status = "ACTIVE" },
            new() { Name = "HP Laptop 15",            AssetTag = "HR-LPT-001",  Type = "LAPTOP",          SerialNumber = "HPLP15001",    PurchaseDate = new DateOnly(2021,  5,  3), AssignedToId = employees[8].EmployeeId, DepartmentId = departments[2].DepartmentId, Status = "MAINTENANCE" },
            new() { Name = "HP Laptop 15",            AssetTag = "HR-LPT-002",  Type = "LAPTOP",          SerialNumber = "HPLP15002",    PurchaseDate = new DateOnly(2021,  5,  3), AssignedToId = employees[9].EmployeeId, DepartmentId = departments[2].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Epson Printer L3150",     AssetTag = "HR-PRN-001",  Type = "PRINTER",         SerialNumber = "EPSL3150001",  PurchaseDate = new DateOnly(2020,  8, 14),                                          DepartmentId = departments[2].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Cisco IP Phone 7945",     AssetTag = "IT-PHN-001",  Type = "PHONE",           SerialNumber = "CSC7945001",   PurchaseDate = new DateOnly(2019,  4, 22), AssignedToId = employees[4].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Logitech MX Keys",        AssetTag = "IT-KBD-001",  Type = "KEYBOARD",        SerialNumber = "LGMX001",      PurchaseDate = new DateOnly(2023,  2, 28), AssignedToId = employees[5].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "ACTIVE" },
            new() { Name = "Dell Docking Station",    AssetTag = "IT-DCK-001",  Type = "DOCKING_STATION", SerialNumber = "DLLDCK001",    PurchaseDate = new DateOnly(2022,  6,  1), AssignedToId = employees[1].EmployeeId, DepartmentId = departments[0].DepartmentId, Status = "INACTIVE" },
        };
        await db.Assets.AddRangeAsync(assets);
        await db.SaveChangesAsync();

        var now = DateTime.UtcNow;
        var adminId = employees[0].EmployeeId;

        var complaints = new List<Complaint>
        {
            new()
            {
                Title = "Laptop screen flickering",
                Description = "The screen on my Dell Latitude 5520 is flickering constantly. It started 3 days ago and makes it impossible to work properly.",
                Priority = "HIGH", Status = "IN_PROGRESS",
                AssetId = assets[0].AssetId, SubmittedById = employees[4].EmployeeId, AssignedToId = employees[1].EmployeeId,
                CreatedAt = now.AddDays(-4), UpdatedAt = now.AddDays(-2),
            },
            new()
            {
                Title = "Monitor not recognized after restart",
                Description = "After every system restart, my LG monitor is not recognized. I need to unplug and replug the DisplayPort cable each time.",
                Priority = "MEDIUM", Status = "IN_REVIEW",
                AssetId = assets[3].AssetId, SubmittedById = employees[4].EmployeeId,
                CreatedAt = now.AddDays(-2), UpdatedAt = now.AddDays(-1),
            },
            new()
            {
                Title = "Laptop battery drains in under 1 hour",
                Description = "The HP EliteBook battery is completely degraded. It lasts only about 45 minutes at low brightness.",
                Priority = "MEDIUM", Status = "RESOLVED",
                AssetId = assets[2].AssetId, SubmittedById = employees[1].EmployeeId, AssignedToId = adminId,
                Resolution = "Battery replaced with genuine HP unit. Device fully functional.",
                CreatedAt = now.AddDays(-15), UpdatedAt = now.AddDays(-5), ResolvedAt = now.AddDays(-5),
            },
            new()
            {
                Title = "Printer paper jam on every print job",
                Description = "The Epson printer jams every time someone tries to print. We had to stop using it entirely.",
                Priority = "HIGH", Status = "NEW",
                AssetId = assets[11].AssetId, SubmittedById = employees[8].EmployeeId,
                CreatedAt = now.AddHours(-3), UpdatedAt = now.AddHours(-3),
            },
            new()
            {
                Title = "ThinkPad keyboard keys stuck",
                Description = "The F5 and F6 keys on my ThinkPad are physically stuck and do not register key presses.",
                Priority = "LOW", Status = "CLOSED",
                AssetId = assets[5].AssetId, SubmittedById = employees[6].EmployeeId,
                Resolution = "Keys cleaned with compressed air and unstuck. User confirmed resolution.",
                CreatedAt = now.AddDays(-20), UpdatedAt = now.AddDays(-10), ResolvedAt = now.AddDays(-12),
            },
            new()
            {
                Title = "IP Phone not receiving incoming calls",
                Description = "My Cisco IP phone stopped receiving incoming calls. Outgoing calls work fine. This is critical for client communication.",
                Priority = "CRITICAL", Status = "IN_PROGRESS",
                AssetId = assets[12].AssetId, SubmittedById = employees[4].EmployeeId, AssignedToId = employees[1].EmployeeId,
                CreatedAt = now.AddDays(-1), UpdatedAt = now.AddHours(-10),
            },
        };
        await db.Complaints.AddRangeAsync(complaints);
        await db.SaveChangesAsync();

        var workflows = new List<ComplaintWorkflow>
        {
            new() { ComplaintId = complaints[0].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[4].EmployeeId, Comment = "Complaint submitted by user",               ChangedAt = now.AddDays(-4) },
            new() { ComplaintId = complaints[0].ComplaintId, OldStatus = "NEW",         NewStatus = "IN_REVIEW",   ChangedById = employees[1].EmployeeId, Comment = "Reviewing the hardware issue",              ChangedAt = now.AddDays(-3) },
            new() { ComplaintId = complaints[0].ComplaintId, OldStatus = "IN_REVIEW",   NewStatus = "IN_PROGRESS", ChangedById = employees[1].EmployeeId, Comment = "Technician assigned; ordering replacement",  ChangedAt = now.AddDays(-2) },
            new() { ComplaintId = complaints[1].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[4].EmployeeId,                                                         ChangedAt = now.AddDays(-2) },
            new() { ComplaintId = complaints[1].ComplaintId, OldStatus = "NEW",         NewStatus = "IN_REVIEW",   ChangedById = employees[1].EmployeeId, Comment = "Under investigation - checking drivers",    ChangedAt = now.AddDays(-1) },
            new() { ComplaintId = complaints[2].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[1].EmployeeId,                                                         ChangedAt = now.AddDays(-15) },
            new() { ComplaintId = complaints[2].ComplaintId, OldStatus = "NEW",         NewStatus = "IN_REVIEW",   ChangedById = adminId,                 Comment = "Battery health test scheduled",             ChangedAt = now.AddDays(-13) },
            new() { ComplaintId = complaints[2].ComplaintId, OldStatus = "IN_REVIEW",   NewStatus = "IN_PROGRESS", ChangedById = adminId,                 Comment = "Battery ordered from HP supplier",          ChangedAt = now.AddDays(-10) },
            new() { ComplaintId = complaints[2].ComplaintId, OldStatus = "IN_PROGRESS", NewStatus = "RESOLVED",    ChangedById = adminId,                 Comment = "Battery replaced successfully",             ChangedAt = now.AddDays(-5) },
            new() { ComplaintId = complaints[3].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[8].EmployeeId, Comment = "Complaint submitted",                       ChangedAt = now.AddHours(-3) },
            new() { ComplaintId = complaints[4].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[6].EmployeeId,                                                         ChangedAt = now.AddDays(-20) },
            new() { ComplaintId = complaints[4].ComplaintId, OldStatus = "NEW",         NewStatus = "IN_REVIEW",   ChangedById = employees[1].EmployeeId, Comment = "Checking keyboard issue",                   ChangedAt = now.AddDays(-18) },
            new() { ComplaintId = complaints[4].ComplaintId, OldStatus = "IN_REVIEW",   NewStatus = "RESOLVED",    ChangedById = employees[1].EmployeeId, Comment = "Keys cleaned with compressed air",          ChangedAt = now.AddDays(-12) },
            new() { ComplaintId = complaints[4].ComplaintId, OldStatus = "RESOLVED",    NewStatus = "CLOSED",      ChangedById = employees[6].EmployeeId, Comment = "User confirmed resolution - closing ticket", ChangedAt = now.AddDays(-10) },
            new() { ComplaintId = complaints[5].ComplaintId, OldStatus = null,          NewStatus = "NEW",         ChangedById = employees[4].EmployeeId,                                                         ChangedAt = now.AddDays(-1) },
            new() { ComplaintId = complaints[5].ComplaintId, OldStatus = "NEW",         NewStatus = "IN_REVIEW",   ChangedById = employees[1].EmployeeId, Comment = "Checking network/SIP configuration",        ChangedAt = now.AddHours(-20) },
            new() { ComplaintId = complaints[5].ComplaintId, OldStatus = "IN_REVIEW",   NewStatus = "IN_PROGRESS", ChangedById = employees[1].EmployeeId, Comment = "Network team notified for SIP fix",         ChangedAt = now.AddHours(-10) },
        };
        await db.ComplaintWorkflows.AddRangeAsync(workflows);

        var comments = new List<ComplaintComment>
        {
            new() { ComplaintId = complaints[0].ComplaintId, AuthorId = employees[4].EmployeeId, Content = "The flickering gets worse in the afternoon when the laptop heats up.",          IsInternal = false, CreatedAt = now.AddDays(-3) },
            new() { ComplaintId = complaints[0].ComplaintId, AuthorId = employees[1].EmployeeId, Content = "Possible GPU or cable issue. Running diagnostics before ordering part.",       IsInternal = true,  CreatedAt = now.AddDays(-2) },
            new() { ComplaintId = complaints[2].ComplaintId, AuthorId = adminId,                  Content = "Battery has been ordered from HP authorized supplier. ETA 3 business days.",  IsInternal = true,  CreatedAt = now.AddDays(-10) },
            new() { ComplaintId = complaints[5].ComplaintId, AuthorId = employees[4].EmployeeId, Content = "This is urgent - I rely on this phone for daily client calls.",                IsInternal = false, CreatedAt = now.AddHours(-22) },
        };
        await db.ComplaintComments.AddRangeAsync(comments);
        await db.SaveChangesAsync();
    }

    private static async Task EnsureMasterAdminAsync(AppDbContext db)
    {
        const string masterEmail = "admin@draxlmaier.com";
        if (await db.Employees.AnyAsync(e => e.Email == masterEmail)) return;

        var dept = await db.Departments.FirstOrDefaultAsync();
        if (dept is null)
        {
            dept = new Department { Name = "Administration", Description = "System administration" };
            db.Departments.Add(dept);
            await db.SaveChangesAsync();
        }

        db.Employees.Add(new Employee
        {
            FirstName    = "Master",
            LastName     = "Admin",
            Email        = masterEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            Role         = "ADMIN",
            DepartmentId = dept.DepartmentId,
            IsActive     = true,
        });
        await db.SaveChangesAsync();
    }
}
