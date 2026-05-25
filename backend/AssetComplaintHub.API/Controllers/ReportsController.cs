using AssetComplaintHub.API.Data;
using AssetComplaintHub.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetComplaintHub.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
public class ReportsController(AppDbContext db, PdfReportService pdfService) : ControllerBase
{
    [HttpGet("pdf")]
    public async Task<IActionResult> GeneratePdf(
        [FromQuery] string? status,
        [FromQuery] int? departmentId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var query = db.Complaints
            .Include(c => c.Asset).ThenInclude(a => a.Department)
            .Include(c => c.SubmittedBy)
            .Include(c => c.AssignedTo)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(c => c.Status == status);
        if (departmentId.HasValue)
            query = query.Where(c => c.Asset.DepartmentId == departmentId);
        if (from.HasValue)
            query = query.Where(c => c.CreatedAt >= from.Value);
        if (to.HasValue)
            query = query.Where(c => c.CreatedAt <= to.Value);

        var complaints = await query.OrderByDescending(c => c.CreatedAt).ToListAsync();

        var filterLabel = string.IsNullOrEmpty(status) ? "All Complaints" : $"Status: {status}";
        if (departmentId.HasValue)
        {
            var deptName = await db.Departments
                .Where(d => d.DepartmentId == departmentId)
                .Select(d => d.Name)
                .FirstOrDefaultAsync();
            filterLabel += $" | Department: {deptName}";
        }

        var pdfBytes = pdfService.GenerateComplaintsReport(complaints, filterLabel);
        return File(pdfBytes, "application/pdf", $"complaints-report-{DateTime.UtcNow:yyyyMMdd-HHmmss}.pdf");
    }
}
